// One Room per game code. It passes messages between the host screen,
// the second player and the phone controller.
import { DurableObject } from 'cloudflare:workers';

const SENDER = { host: 'HOST', player: 'CLIENT', controller: 'CONTROLLER' };

export class Room extends DurableObject {
  async fetch(request) {
    const url = new URL(request.url);
    const role = url.searchParams.get('role');
    const [client, server] = Object.values(new WebSocketPair());
    const hasHost = this.ctx.getWebSockets('host').length > 0;
    const taken = role !== 'host' && !hasHost;
    if (role === 'host' && hasHost) return new Response('Room in use', { status: 409 });

    this.ctx.acceptWebSocket(server, [role]);
    if (taken) {
      this.send([server], 'declined', `Could not find host with the token: ${url.searchParams.get('room')}`);
    } else if (role === 'host') {
      this.send([server], 'hostReady', url.searchParams.get('room'));
    } else if (role === 'controller') {
      this.send(this.ctx.getWebSockets(), 'controllerReady');
    } else {
      this.send(this.ctx.getWebSockets(), 'ready', Array.from({ length: 10000 }, Math.random));
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  send(sockets, ...message) {
    const text = JSON.stringify(message);
    for (const ws of sockets) {
      try {
        ws.send(text);
      } catch {
        // The socket closed. webSocketClose handles it.
      }
    }
  }

  webSocketMessage(ws, text) {
    if (typeof text !== 'string' || text.length > 4096) return;
    let message;
    try {
      message = JSON.parse(text);
    } catch {
      return;
    }
    const [name, , data] = Array.isArray(message) ? message : [];
    const role = this.ctx.getTags(ws)[0];
    if (name === 'gameOver') return this.send(this.ctx.getWebSockets(), 'gameOver');
    if (!data || typeof data !== 'object') return;
    if (name === 'gameControl') this.send(this.ctx.getWebSockets('host'), 'gameControl', { ...data, sender: 'CONTROLLER' });
    if (name === 'gameEvent') this.send(this.ctx.getWebSockets(), 'gameEvent', { ...data, sender: SENDER[role] });
  }

  webSocketClose(ws) {
    if (this.ctx.getTags(ws)[0] === 'host') this.send(this.ctx.getWebSockets(), 'gameOver');
  }
}

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/ws') return env.ASSETS.fetch(request);
    const room = url.searchParams.get('room') ?? '';
    const role = url.searchParams.get('role') ?? '';
    const origin = request.headers.get('origin');
    if (request.headers.get('upgrade') !== 'websocket' || !/^[a-z0-9]{4,16}$/.test(room) || !(role in SENDER)) {
      return new Response('Bad request', { status: 400 });
    }
    if (origin && new URL(origin).host !== url.host) return new Response('Forbidden', { status: 403 });
    return env.ROOMS.get(env.ROOMS.idFromName(room)).fetch(request);
  },
};
