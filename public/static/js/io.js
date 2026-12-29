// The part of the socket.io client API that the game uses, on a plain WebSocket.
// Each game code is one Durable Object room. Messages are [event, ...args].
(function () {
  var LETTERS = "abcdefghjkmnpqrstuvwxyz23456789";

  function code() {
    var bytes = crypto.getRandomValues(new Uint8Array(8));
    return Array.prototype.map.call(bytes, function (b) { return LETTERS[b % LETTERS.length]; }).join("");
  }

  window.io = {
    connect: function () {
      var handlers = {}, ws = null, queue = [];

      function fire(name, args) {
        if (handlers[name]) handlers[name].apply(null, args);
      }

      function open(room, role) {
        if (ws) { ws.onmessage = ws.onclose = null; ws.close(); }
        var scheme = location.protocol === "https:" ? "wss://" : "ws://";
        ws = new WebSocket(scheme + location.host + "/ws?room=" + encodeURIComponent(room) + "&role=" + role);
        ws.onopen = function () { queue.splice(0).forEach(function (m) { ws.send(m); }); };
        ws.onmessage = function (e) {
          var m = JSON.parse(e.data);
          fire(m[0], m.slice(1));
        };
      }

      return {
        on: function (name, fn) { handlers[name] = fn; },
        emit: function (name) {
          var args = Array.prototype.slice.call(arguments, 1);
          if (name === "host") return open(code(), "host");
          if (name === "join") return open(String(args[0] || "").trim(), args[1] ? "controller" : "player");
          var message = JSON.stringify([name].concat(args));
          if (ws && ws.readyState === 1) ws.send(message); else queue.push(message);
        }
      };
    }
  };
})();
