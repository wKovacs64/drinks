import "#/test/setup.ts";
import { beforeEach, describe, test, type TestContext } from "remix/test";
import { expect } from "remix/assert";
import { http, HttpResponse } from "msw/http";
import { createDrinksService } from "#/app/modules/drinks/drinks.ts";
import { getDb } from "#/app/db/client.ts";
import { resetAndSeedDatabase } from "#/test/database.ts";
import { server as requestMocks } from "#/test/server.ts";
import { createDrinkWriteService } from "./write-service.ts";

const purgeUrl = "https://api.fastly.com/service/:serviceId/purge";
const imageFileUrl = "https://api.imagekit.io/v1/files/:fileId";
const slug = "test-margarita";

const draft = {
  slug,
  title: "Renamed Margarita",
  calories: 200,
  ingredients: ["2 oz tequila"],
  tags: ["tequila"],
  notes: null,
  rank: 10,
  status: "published" as const,
};

function captureLoggedErrorNames(testContext: TestContext) {
  const logError = testContext.mock.method(console, "error", () => undefined);

  return () =>
    logError.mock.calls.map((call) => {
      const cause: unknown = call.arguments.at(-1);

      return cause instanceof Error ? cause.name : cause;
    });
}

function mockRemoteCall(
  method: "post" | "delete",
  url: string,
  respond: () => Response | Promise<Response>,
) {
  const received = Promise.withResolvers<undefined>();

  requestMocks.use(
    http[method](url, () => {
      received.resolve(undefined);

      return respond();
    }),
  );

  return received.promise;
}

const neverAnswer = () => new Promise<Response>(() => undefined);

const answerAfterTwoSeconds = () =>
  new Promise<Response>((resolve) => {
    setTimeout(() => resolve(new HttpResponse(null, { status: 204 })), 2_000);
  });

beforeEach(resetAndSeedDatabase);

describe("remote follow-ups to a committed Drink write", () => {
  test("a purge that never answers becomes a warning after 5 seconds", async (testContext) => {
    const loggedErrorNames = captureLoggedErrorNames(testContext);
    const clock = testContext.useFakeTimers();
    const purgeReceived = mockRemoteCall("post", purgeUrl, neverAnswer);

    const update = createDrinkWriteService().update({ slug, draft });
    await purgeReceived;
    clock.advance(5_000);

    expect(await update).toEqual({ kind: "success", notices: ["cacheRefreshFailed"] });
    expect(loggedErrorNames()).toEqual(["TimeoutError"]);

    const saved = await createDrinksService({ db: getDb() }).findDrinkEditorBySlug(slug);
    expect(saved?.initialValues.title).toBe("Renamed Margarita");
  });

  test("a stalled image deletion shares the 5 seconds of a stalled purge", async (testContext) => {
    const loggedErrorNames = captureLoggedErrorNames(testContext);
    const clock = testContext.useFakeTimers();
    const purgeReceived = mockRemoteCall("post", purgeUrl, neverAnswer);
    const deletionReceived = mockRemoteCall("delete", imageFileUrl, neverAnswer);

    const deletion = createDrinkWriteService().delete({ slug });
    await Promise.all([purgeReceived, deletionReceived]);
    clock.advance(5_000);

    expect(await deletion).toEqual({
      kind: "success",
      notices: ["oldImageCleanupFailed", "cacheRefreshFailed"],
    });
    expect(loggedErrorNames()).toEqual(["TimeoutError", "TimeoutError"]);
  });

  test("an image deletion told to retry in an hour stops after 5 seconds", async (testContext) => {
    const loggedErrorNames = captureLoggedErrorNames(testContext);
    const clock = testContext.useFakeTimers();
    const startTimer = testContext.mock.method(globalThis, "setTimeout");

    void mockRemoteCall(
      "delete",
      imageFileUrl,
      () => new HttpResponse(null, { status: 503, headers: { "Retry-After": "3600" } }),
    );

    const deletion = createDrinkWriteService().delete({ slug });
    await testContext.waitFor(() => {
      expect(startTimer.mock.calls.some((call) => call.arguments[1] === 3_600_000)).toBe(true);
    });
    clock.advance(5_000);

    expect(await deletion).toMatchObject({ kind: "success", notices: ["oldImageCleanupFailed"] });
    expect(loggedErrorNames()).toEqual(["TimeoutError"]);
  });

  test("follow-ups that answer after 2 seconds succeed", async (testContext) => {
    const clock = testContext.useFakeTimers();
    const purgeReceived = mockRemoteCall("post", purgeUrl, answerAfterTwoSeconds);
    const deletionReceived = mockRemoteCall("delete", imageFileUrl, answerAfterTwoSeconds);

    const deletion = createDrinkWriteService().delete({ slug });
    await Promise.all([purgeReceived, deletionReceived]);
    clock.advance(2_000);

    expect(await deletion).toEqual({ kind: "success", notices: [] });
  });

  test("an image deletion recovers from two failed attempts", async () => {
    const responses = [503, 503, 204];

    requestMocks.use(
      http.delete(
        imageFileUrl,
        () =>
          new HttpResponse(null, {
            status: responses.shift(),
            headers: { "Retry-After-Ms": "1" },
          }),
      ),
    );

    expect(await createDrinkWriteService().delete({ slug })).toEqual({
      kind: "success",
      notices: [],
    });
    expect(responses).toEqual([]);
  });
});
