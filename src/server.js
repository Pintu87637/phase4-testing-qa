import http from "node:http";
import { randomUUID } from "node:crypto";
import { PayloadTooLargeError, ValidationError } from "./errors.js";
import { InventoryStore } from "./inventory.js";
import { DefaultPaymentGateway, OrderService } from "./orderService.js";

const MAX_BODY_BYTES = 64 * 1024; // 64 KB limit prevents memory exhaustion

export const DEFAULT_CATALOG = [
  { sku: "KB-MECH", name: "Mechanical Keyboard", category: "peripherals", unitPriceCents: 12000, stock: 25 },
  { sku: "MS-ERGO", name: "Ergonomic Mouse", category: "peripherals", unitPriceCents: 6500, stock: 40 },
  { sku: "MN-4K27", name: "27-inch 4K Monitor", category: "displays", unitPriceCents: 35000, stock: 10 },
  { sku: "USB-HUB", name: "USB-C Multiport Hub", category: "accessories", unitPriceCents: 4500, stock: 50 },
];

function sendJson(res, statusCode, payload, requestId) {
  const body = JSON.stringify(payload);
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "X-Request-Id": requestId,
  };
  if (statusCode === 413) {
    headers.Connection = "close";
  }
  res.writeHead(statusCode, headers);
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    let aborted = false;

    req.on("data", (chunk) => {
      if (aborted) return;
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        aborted = true;
        // Pause incoming stream without destroying the shared socket so 413 JSON can be written cleanly.
        req.pause();
        reject(new PayloadTooLargeError());
        return;
      }
      chunks.push(chunk);
    });

    req.on("end", () => {
      if (aborted) return;
      const raw = Buffer.concat(chunks).toString("utf-8").trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new ValidationError("Malformed JSON request body"));
      }
    });

    req.on("error", (err) => {
      if (!aborted) reject(err);
    });
  });
}

export function createApp({
  catalog = DEFAULT_CATALOG,
  paymentGateway = new DefaultPaymentGateway(),
} = {}) {
  const inventory = new InventoryStore(catalog);
  const orderService = new OrderService({ inventory, paymentGateway });

  const server = http.createServer(async (req, res) => {
    const requestId = req.headers["x-request-id"] || randomUUID();
    const url = new URL(req.url || "/", "http://localhost");
    const path = url.pathname;
    const method = req.method || "GET";

    try {
      if (method === "GET" && path === "/health") {
        return sendJson(res, 200, { status: "ok", service: "orderflow-qa" }, requestId);
      }

      if (method === "GET" && path === "/products") {
        const category = url.searchParams.get("category");
        const products = inventory.listProducts(category);
        return sendJson(res, 200, { count: products.length, products }, requestId);
      }

      if (method === "GET" && path.startsWith("/products/")) {
        const sku = decodeURIComponent(path.slice("/products/".length));
        const product = inventory.getProduct(sku);
        return sendJson(res, 200, { product }, requestId);
      }

      if (method === "POST" && path === "/orders") {
        const body = await readJsonBody(req);
        const order = await orderService.createOrder({
          customerId: body.customerId,
          items: body.items,
          promoCode: body.promoCode ?? null,
          paymentToken: body.paymentToken,
        });
        return sendJson(res, 201, { order }, requestId);
      }

      if (method === "GET" && path === "/orders") {
        const orders = orderService.listOrders();
        return sendJson(res, 200, { count: orders.length, orders }, requestId);
      }

      const cancelMatch = path.match(/^\/orders\/([^/]+)\/cancel$/);
      if (method === "POST" && cancelMatch) {
        const orderId = decodeURIComponent(cancelMatch[1]);
        const order = await orderService.cancelOrder(orderId);
        return sendJson(res, 200, { order }, requestId);
      }

      const orderMatch = path.match(/^\/orders\/([^/]+)$/);
      if (method === "GET" && orderMatch) {
        const orderId = decodeURIComponent(orderMatch[1]);
        const order = orderService.getOrder(orderId);
        return sendJson(res, 200, { order }, requestId);
      }

      return sendJson(res, 404, { error: "Route not found", path, method }, requestId);
    } catch (err) {
      const statusCode = Number.isInteger(err?.statusCode) ? err.statusCode : 500;
      const message = statusCode === 500 ? "Internal server error" : err.message;
      return sendJson(
        res,
        statusCode,
        {
          error: message,
          type: err?.name || "Error",
          ...(err?.field ? { field: err.field } : {}),
        },
        requestId
      );
    }
  });

  return { server, inventory, orderService };
}

// Allow running directly: `node src/server.js`
if (import.meta.url === `file:///${process.argv[1]?.replace(/\\/g, "/")}`) {
  const port = Number(process.env.PORT || 3000);
  const { server } = createApp();
  server.listen(port, () => {
    console.log(`OrderFlow QA server listening on http://localhost:${port}`);
  });
}
