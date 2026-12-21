// 1x1 PNG, enough for the upload inputs to accept.
export const PNG = {
  name: "photo.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64",
  ),
};

const json = (route, body, status = 200) =>
  route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

/** Make the app think a user is signed in, with no real Neon Auth. */
export async function mockSignedIn(page) {
  await page.route("**/api/auth/**", (route) =>
    json(route, {
      user: { id: "u1", name: "Test User", email: "test@example.com" },
      session: { token: "opaque" },
    }),
  );
}

export { json };
