import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { io } from "socket.io-client";

const baseUrl = `http://localhost:${process.env.PORT || 3000}`;
const sockets = [];
const suffix = randomUUID().slice(0, 8);
const password = `Prueba-${randomUUID()}`;

async function request(path, status, { method = "GET", token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers["Content-Type"] = "application/json";
  const response = await fetch(`${baseUrl}/api${path}`, {
    method, headers, body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(8000),
  });
  assert.equal(response.status, status, `${method} ${path}`);
  return response.json();
}

async function register(name) {
  const email = `check-${name.toLowerCase()}-${suffix}@example.invalid`;
  const result = await request("/auth/register", 201, { method: "POST", body: { name, email, password } });
  assert.deepEqual(Object.keys(result.user).sort(), ["email", "id", "name"]);
  assert.ok(result.token);
  return { ...result, email };
}

function openSocket(token) {
  const socket = io(baseUrl, { auth: { token }, autoConnect: false, reconnection: false, timeout: 5000 });
  sockets.push(socket);
  return socket;
}

async function connect(socket) {
  return new Promise((resolve, reject) => {
    function cleanup() {
      socket.off("connect", connected);
      socket.off("connect_error", failed);
    }
    function connected() {
      cleanup();
      resolve();
    }
    function failed(error) {
      cleanup();
      reject(error);
    }
    socket.on("connect", connected);
    socket.on("connect_error", failed);
    socket.connect();
  });
}

function inbox(socket) {
  const messages = [];
  socket.on("message:new", (message) => messages.push(message));
  return messages;
}

async function eventually(check) {
  const until = Date.now() + 5000;
  while (!check() && Date.now() < until) await Bun.sleep(25);
  assert.ok(check(), "No se recibieron los eventos esperados");
}

try {
  assert.equal((await request("/health", 200)).database, "connected");
  const [ana, luis, outsider] = await Promise.all([register("Ana"), register("Luis"), register("Elena")]);
  const login = await request("/auth/login", 200, { method: "POST", body: { email: ana.email, password } });
  assert.deepEqual(login.user, ana.user);
  await request("/auth/login", 401, { method: "POST", body: { email: ana.email, password: "incorrecta" } });
  await request("/auth/register", 409, { method: "POST", body: { name: "Ana", email: ana.email, password } });
  await request("/users", 401);
  await request("/users", 401, { token: "invalido" });
  await assert.rejects(connect(openSocket()), /No autorizado/);
  await assert.rejects(connect(openSocket("invalido")), /No autorizado/);
  console.log("OK PostgreSQL, registro 201, login 200, credenciales inválidas 401 y correo duplicado 409.");
  console.log("OK REST y Socket.IO rechazan tokens ausentes o inválidos.");

  const { users } = await request("/users?limit=100", 200, { token: ana.token });
  assert.ok(users.some((user) => user.id === luis.user.id));
  assert.ok(users.every((user) => user.id !== ana.user.id && !("password" in user)));
  const { conversation } = await request("/conversations", 201, {
    method: "POST", token: ana.token, body: { memberIds: [luis.user.id, luis.user.id] },
  });
  assert.equal(conversation.members.length, 2);
  const path = `/conversations/${conversation.id}/messages`;
  const { conversations } = await request("/conversations", 200, { token: luis.token });
  assert.ok(conversations.some((chat) => chat.id === conversation.id));
  const { conversations: otherConversations } = await request("/conversations", 200, { token: outsider.token });
  assert.ok(otherConversations.every((chat) => chat.id !== conversation.id));

  const first = openSocket(ana.token);
  const second = openSocket(luis.token);
  const third = openSocket(outsider.token);
  await Promise.all([connect(first), connect(second), connect(third)]);
  const anaInbox = inbox(first);
  const luisInbox = inbox(second);
  const outsiderInbox = inbox(third);
  const send = (socket, content) => socket.timeout(5000).emitWithAck("message:send", {
    conversationId: conversation.id, content,
  });

  await request(path, 400, { method: "POST", token: ana.token, body: { content: "   " } });
  assert.equal((await send(first, "   ")).ok, false);
  await request(path, 403, { token: outsider.token });
  await request(path, 403, { method: "POST", token: outsider.token, body: { content: "Rechazar por REST" } });
  assert.equal((await send(third, "Rechazar por socket")).ok, false);
  assert.deepEqual((await request(path, 200, { token: ana.token })).messages, []);
  console.log("OK mensaje vacío rechazado y usuario ajeno recibe 403 en REST y rechazo en Socket.IO, sin inserciones.");

  const sent = [];
  for (let index = 1; index <= 3; index += 1) {
    const fromAna = await send(first, `Ana ${index}`);
    const fromLuis = await send(second, `Luis ${index}`);
    assert.equal(fromAna.message.senderId, ana.user.id);
    assert.equal(fromLuis.message.senderId, luis.user.id);
    sent.push(fromAna.message.id, fromLuis.message.id);
  }
  await eventually(() => anaInbox.length >= 6 && luisInbox.length >= 6);
  assert.deepEqual(anaInbox.map(({ id }) => id), sent);
  assert.deepEqual(luisInbox.map(({ id }) => id), sent);
  console.log("OK seis mensajes bidireccionales, tres por usuario, con un evento por envío en cada cliente.");

  const { message: rest } = await request(path, 201, {
    method: "POST", token: ana.token, body: { content: "Mensaje por REST" },
  });
  await eventually(() => luisInbox.some(({ id }) => id === rest.id));
  assert.ok(anaInbox.some(({ id }) => id === rest.id));
  assert.deepEqual(outsiderInbox, []);
  console.log("OK HTTP 201 emite message:new para los dos participantes sin avisar al usuario ajeno.");

  second.disconnect();
  const offline = await send(first, "Mensaje durante la desconexión");
  assert.ok(offline.ok);
  await connect(second);
  const history = await request(`${path}?limit=2`, 200, { token: luis.token });
  assert.ok(history.messages.some(({ id }) => id === offline.message.id));
  assert.ok(history.nextCursor);
  const older = await request(`${path}?limit=2&before=${history.nextCursor}`, 200, { token: luis.token });
  assert.equal(older.messages.length, 2);
  assert.equal(new Set([...history.messages, ...older.messages].map(({ id }) => id)).size, 4);
  console.log("OK historial recuperado tras desconexión, con dos páginas sin repetir IDs.");
} finally {
  for (const socket of sockets) socket.disconnect();
}
