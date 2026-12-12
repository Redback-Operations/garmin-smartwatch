
import assert from "node:assert/strict";

import test from "node:test";

import { onRequest } from "../functions/_middleware.ts";

const env = {

  SITE_USER: "test-user",

  SITE_PASSWORD: "test-password",

};

function basicAuth(user: string, password: string) {

  return "Basic " + btoa(`${user}:${password}`);

}

async function check(

  path: string,

  authorization?: string,

  settings: { SITE_USER?: string; SITE_PASSWORD?: string } = env

) {

  let nextCalled = false;

  const headers = new Headers();

  if (authorization !== undefined) {

    headers.set("Authorization", authorization);

  }

  const response = await onRequest({

    request: new Request(`https://example.test${path}`, { headers }),

    env: settings,

    next: async () => {

      nextCalled = true;

      return new Response("Protected content", { status: 200 });

    },

  });

  return { response, nextCalled };

}

test("SEC01: rejects unauthenticated page requests", async () => {

  for (const path of ["/", "/upload", "/runs/1", "/trends"]) {

    const result = await check(path);

    assert.equal(result.response.status, 401);

    assert.equal(result.nextCalled, false);

    assert.ok(result.response.headers.has("WWW-Authenticate"));

  }

});

test("SEC02: rejects incorrect passwords", async () => {

  const result = await check("/", basicAuth("test-user", "wrong"));

  assert.equal(result.response.status, 401);

  assert.equal(result.nextCalled, false);

});

test("SEC03: rejects incorrect usernames", async () => {

  const result = await check("/", basicAuth("wrong", "test-password"));

  assert.equal(result.response.status, 401);

  assert.equal(result.nextCalled, false);

});

test("SEC04: rejects malformed authorization headers", async () => {

  for (const header of ["Bearer test", "Basic !!!", "Basic " + btoa("invalid")]) {

    const result = await check("/", header);

    assert.equal(result.response.status, 401);

    assert.equal(result.nextCalled, false);

  }

});

test("SEC05: accepts valid credentials", async () => {

  const result = await check("/", basicAuth("test-user", "test-password"));

  assert.equal(result.response.status, 200);

  assert.equal(result.nextCalled, true);

});

test("SEC06: fails closed when login settings are missing", async () => {

  for (const settings of [

    {},

    { SITE_USER: "test-user" },

    { SITE_PASSWORD: "test-password" },

  ]) {

    const result = await check("/", undefined, settings);

    assert.equal(result.response.status, 503);

    assert.equal(result.nextCalled, false);

  }

});

test("SEC07: rejects unauthenticated API requests at middleware level", async () => {

  const result = await check("/api/runs");

  assert.equal(result.response.status, 401);

  assert.equal(result.nextCalled, false);

});
