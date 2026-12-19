// =====================================================
 // OHMS SWEET OHM
 // MEMBER 5 - KITCHEN DISPLAY SYSTEM
 // KONG GATEWAY INTEGRATION
 // =====================================================

 const STORAGE_KEY_KDS = "ohms_sweet_ohm_kds_enabled";
 const STORAGE_KEY_KONG_URL = "ohms_sweet_ohm_kong_url";
 const STORAGE_KEY_KONG_PATH = "ohms_sweet_ohm_kong_path";

 const ERPNEXT_URL = "http://localhost:8080/login";
 const DEFAULT_KONG_URL = "http://localhost:8000";
 const DEFAULT_KONG_PATH = "/api/v1/kitchen/orders";

 const POLL_INTERVAL_MS = 5000;

 let KDS_ENABLED =
     localStorage.getItem(STORAGE_KEY_KDS) !== "false";

 let kongBaseUrl =
     localStorage.getItem(STORAGE_KEY_KONG_URL) ||
     DEFAULT_KONG_URL;

 let kongQueuePath =
     localStorage.getItem(STORAGE_KEY_KONG_PATH) ||
     DEFAULT_KONG_PATH;

 let kongConnected = false;
 let kongStatusDetail = "Connecting to Kong Gateway...";

 let orders = [];
 let isFetching = false;
 let isUpdating = false;

 // =====================================================
 // ELEMENT HELPER
 // =====================================================

 const el = id => document.getElementById(id);

 // =====================================================
 // BUILD API URL
 // =====================================================

 function buildKongUrl(path) {

     const base = kongBaseUrl.trim().replace(/\/+$/, "");

     const endpoint = path.startsWith("/")
         ? path
         : "/" + path;

     return base + endpoint;
 }

 // =====================================================
 // SAFE HTML
 // =====================================================

 function escapeHtml(value) {

     return String(value ?? "").replace(
         /[&<>"']/g,
         char => ({
             "&": "&amp;",
             "<": "&lt;",
             ">": "&gt;",
             '"': "&quot;",
             "'": "&#39;"
         })[char]
     );
 }

 // =====================================================
 // EMPTY STATE
 // =====================================================

 function showEmptyState(title, message, symbol = "Ω") {

     const queue = el("queue");

     if (!queue) return;

     queue.innerHTML = `
<div class="empty-state">
<span>${escapeHtml(symbol)}</span>
<h3>${escapeHtml(title)}</h3>
<p>${escapeHtml(message)}</p>
</div>
     `;
 }

 // =====================================================
 // KONG CONNECTION UI
 // =====================================================

 function syncKongUi() {

     const urlInput = el("kong-url-input");
     const pathInput = el("kong-path-input");
     const badge = el("kong-status-badge");
     const detail = el("kong-status-detail");

     if (urlInput && document.activeElement !== urlInput) {
         urlInput.value = kongBaseUrl;
     }

     if (pathInput && document.activeElement !== pathInput) {
         pathInput.value = kongQueuePath;
     }

     if (badge) {

         badge.textContent = kongConnected
             ? "● Kong: Connected"
             : "● Kong: Disconnected";

         badge.classList.toggle(
             "connected",
             kongConnected
         );

         badge.classList.toggle(
             "disconnected",
             !kongConnected
         );
     }

     if (detail) {
         detail.textContent = kongStatusDetail;
     }

     const refreshButton = el("refresh-btn");

     if (refreshButton) {
         refreshButton.disabled =
             !KDS_ENABLED || isFetching || isUpdating;
     }
 }

 // =====================================================
 // KITCHEN SWITCH
 // =====================================================

 function syncToggleUi() {

     const toggle = el("kds-toggle");

     if (toggle) {
         toggle.checked = KDS_ENABLED;
     }
 }

 function setKdsEnabled(enabled) {

     KDS_ENABLED = Boolean(enabled);

     localStorage.setItem(
         STORAGE_KEY_KDS,
         String(KDS_ENABLED)
     );

     syncToggleUi();

     if (KDS_ENABLED) {
         fetchKitchenQueue(true);
     } else {
         renderQueue();
     }
 }

 // =====================================================
 // NORMALIZE ORDER STATUS
 // =====================================================

 function normalizeStatus(rawStatus) {

     const status = String(rawStatus || "")
         .trim()
         .toUpperCase();

     if (
         status === "PENDING" ||
         status === "RECEIVED"
     ) {
         return "RECEIVED";
     }

     if (status === "PREPARING") {
         return "PREPARING";
     }

     if (status === "READY") {
         return "READY";
     }

     if (
         status === "SERVED" ||
         status === "COMPLETED"
     ) {
         return "COMPLETED";
     }

     if (
         status === "CANCELLED" ||
         status === "CANCELED"
     ) {
         return "CANCELLED";
     }

     return "UNKNOWN";
 }

 // =====================================================
 // MAP ERP ORDERS
 // =====================================================

 function mapErpOrder(row) {

     const orderNo =
         row.order_no ||
         row.order_id ||
         row.name;

     const paymentStatus = String(
         row.payment_status || ""
     ).trim().toUpperCase();

     return {

         order_id: orderNo
             ? String(orderNo)
             : "",

         order_no: orderNo
             ? String(orderNo)
             : "",

         is_approved: row.is_approved !== false,

         payment_status: paymentStatus,

         fulfillment_status: normalizeStatus(
             row.fulfillment_status ||
             row.remarks
         ),

         created_at:
             row.created_at ||
             row.creation,

         items: Array.isArray(row.items)

             ? row.items.map(item => ({

                 name:
                     item.item_name ||
                     item.name ||
                     item.item_code ||
                     "Unknown Item",

                 qty: Number(item.qty) || 0

             }))

             : []
     };
 }

 // =====================================================
 // FILTER ACTIVE KITCHEN ORDERS
 // =====================================================

 function getVisibleOrders(list) {

     return list

         .filter(order =>

             order.order_no &&

             order.is_approved &&

             (
                 order.payment_status === "PAID" ||
                 order.payment_status === ""
             ) &&

             [
                 "RECEIVED",
                 "PREPARING",
                 "READY"
             ].includes(order.fulfillment_status)

         )

         .sort((a, b) => {

             const timeA =
                 new Date(a.created_at).getTime() || 0;

             const timeB =
                 new Date(b.created_at).getTime() || 0;

             return timeA - timeB;
         });
 }

 // =====================================================
 // UPDATE ORDER COUNTERS
 // =====================================================

 function updateStatistics() {

     const visibleOrders = KDS_ENABLED
         ? getVisibleOrders(orders)
         : [];

     const received = visibleOrders.filter(
         order => order.fulfillment_status === "RECEIVED"
     ).length;

     const preparing = visibleOrders.filter(
         order => order.fulfillment_status === "PREPARING"
     ).length;

     const ready = visibleOrders.filter(
         order => order.fulfillment_status === "READY"
     ).length;

     if (el("received-count")) {
         el("received-count").textContent = received;
     }

     if (el("preparing-count")) {
         el("preparing-count").textContent = preparing;
     }

     if (el("ready-count")) {
         el("ready-count").textContent = ready;
     }
 }

 // =====================================================
 // FETCH LIVE KITCHEN ORDERS
 // =====================================================

 async function fetchKitchenQueue(showLoading = false) {

     if (!KDS_ENABLED) {
         renderQueue();
         return;
     }

     if (isFetching || isUpdating) return;

     isFetching = true;

     syncKongUi();

     if (showLoading) {

         showEmptyState(
             "Loading kitchen orders...",
             "Retrieving paid orders from Kong Gateway."
         );
     }

     const endpoint = buildKongUrl(kongQueuePath);

     const controller = new AbortController();

     const timeout = setTimeout(
         () => controller.abort(),
         15000
     );

     try {

         const response = await fetch(endpoint, {

             method: "GET",

             credentials: "omit",

             cache: "no-store",

             signal: controller.signal,

             headers: {
                 Accept: "application/json"
             }
         });

         if (!response.ok) {

             throw new Error(
                 `HTTP ${response.status}`
             );
         }

         const data = await response.json();

         let rawOrders;

         if (Array.isArray(data)) {

             rawOrders = data;

         } else if (Array.isArray(data.orders)) {

             rawOrders = data.orders;

         } else if (Array.isArray(data.message?.orders)) {

             rawOrders = data.message.orders;

         } else {

             throw new Error(
                 "Invalid kitchen API response."
             );
         }

         orders = rawOrders.map(mapErpOrder);

         kongConnected = true;

         const activeCount =
             getVisibleOrders(orders).length;

         kongStatusDetail =
             `Connected | ${activeCount} active orders`;

         console.log(
             "Ohms Sweet Ohm kitchen orders:",
             orders
         );

     } catch (error) {

         kongConnected = false;

         const message = error.name === "AbortError"
             ? "Request timed out."
             : error.message;

         kongStatusDetail =
             "Connection failed: " + message;

         console.error(
             "Kitchen API error:",
             error
         );

     } finally {

         clearTimeout(timeout);

         isFetching = false;

         syncKongUi();

         renderQueue();
     }
 }

 // =====================================================
 // UPDATE PREPARING / READY STATUS
 // =====================================================

 async function setFulfillmentStatus(
     orderId,
     nextUiStatus
 ) {

     if (
         !KDS_ENABLED ||
         !kongConnected ||
         isUpdating ||
         isFetching
     ) {
         return;
     }

     const order = orders.find(
         item => item.order_id === String(orderId)
     );

     if (!order) {
         alert("Order not found.");
         return;
     }

     const status = String(nextUiStatus)
         .trim()
         .toUpperCase();

     if (!["PREPARING", "READY"].includes(status)) {
         return;
     }

     if (
         status === "PREPARING" &&
         order.fulfillment_status !== "RECEIVED"
     ) {
         return;
     }

     if (
         status === "READY" &&
         order.fulfillment_status !== "PREPARING"
     ) {
         return;
     }

     const endpoint = buildKongUrl(
         `/api/v1/orders/${encodeURIComponent(
             order.order_no
         )}/${status.toLowerCase()}`
     );

     isUpdating = true;

     renderQueue();

     const controller = new AbortController();

     const timeout = setTimeout(
         () => controller.abort(),
         15000
     );

     try {

         const response = await fetch(endpoint, {

             method: "POST",

             credentials: "omit",

             signal: controller.signal,

             headers: {
                 Accept: "application/json"
             }
         });

         if (!response.ok) {

             const errorText = await response.text();

             throw new Error(
                 `HTTP ${response.status}: ${errorText}`
             );
         }

         const updatedOrder = await response.json();

         const confirmedStatus = normalizeStatus(

             updatedOrder.fulfillment_status ||

             updatedOrder.order?.fulfillment_status ||

             updatedOrder.message?.fulfillment_status

         );

         if (confirmedStatus !== status) {

             throw new Error(
                 "Backend did not confirm the requested status."
             );
         }

         orders = orders.map(item =>

             item.order_id === String(orderId)

                 ? {
                     ...item,
                     fulfillment_status: confirmedStatus
                 }

                 : item
         );

         kongStatusDetail =
             `Order ${order.order_no} marked ${confirmedStatus}`;

         console.log(
             "Order updated:",
             updatedOrder
         );

     } catch (error) {

         console.error(
             "Status update failed:",
             error
         );

         alert(
             "Unable to confirm order status.\n" +
             error.message +
             "\nThe kitchen queue will refresh."
         );

     } finally {

         clearTimeout(timeout);

         isUpdating = false;

         syncKongUi();

         renderQueue();

         await fetchKitchenQueue(false);
     }
 }

 // =====================================================
 // RENDER KITCHEN ORDER CARDS
 // =====================================================

 function renderQueue() {

     const queue = el("queue");
     const banner = el("status-banner");

     if (!queue) return;

     syncToggleUi();

     syncKongUi();

     updateStatistics();

     // KITCHEN OFF

     if (!KDS_ENABLED) {

         if (banner) {
             banner.textContent = "Kitchen Display: OFF";
         }

         showEmptyState(
             "Kitchen Display is OFF",
             "Turn on the kitchen switch to receive orders."
         );

         return;
     }

     // KITCHEN STATUS

     if (banner) {

         banner.textContent = kongConnected
             ? "Kitchen Display: ON"
             : "Kitchen: Disconnected";
     }

     // CONNECTION FAILED

     if (!kongConnected && orders.length === 0) {

         showEmptyState(
             "Connection unavailable",
             kongStatusDetail +
             ". Check your gateway URL and backend service.",
             "!"
         );

         return;
     }

     // NO ACTIVE ORDERS

     const visibleOrders = getVisibleOrders(orders);

     if (visibleOrders.length === 0) {

         showEmptyState(

             "No orders yet",

             kongConnected
                 ? "Paid orders will automatically appear here."
                 : "Disconnected. No cached active orders."
         );

         return;
     }

     // RENDER ORDERS

     queue.innerHTML = visibleOrders.map(order => {

         const status = order.fulfillment_status;

         const badgeClass =

             status === "READY"
                 ? "ready"
                 : status === "PREPARING"
                     ? "preparing"
                     : "";

         const cardClass =

             status === "READY"
                 ? "ready-card"
                 : status === "PREPARING"
                     ? "preparing-card"
                     : "";

         const orderDate = new Date(order.created_at);

         const timeLabel =

             order.created_at &&
             !Number.isNaN(orderDate.getTime())

                 ? orderDate.toLocaleTimeString(
                     [],
                     {
                         hour: "2-digit",
                         minute: "2-digit"
                     }
                 )

                 : "--:--";

         const itemsHtml = order.items.length

             ? order.items.map(item => `

<li>

<span class="item-quantity">
                         ${escapeHtml(item.qty)}x
</span>

<span>
                         ${escapeHtml(item.name)}
</span>

</li>

             `).join("")

             : "<li>No item details available.</li>";

         const preparingDisabled =

             status !== "RECEIVED" ||

             !kongConnected ||

             isUpdating ||

             isFetching;

         const readyDisabled =

             status !== "PREPARING" ||

             !kongConnected ||

             isUpdating ||

             isFetching;

         return `

<article class="order-card ${cardClass}">

<div class="order-top">

<strong>
                         #${escapeHtml(order.order_no)}
</strong>

<span class="badge ${badgeClass}">
                         ${escapeHtml(status)}
</span>

</div>

<small>
                     Order Time: ${escapeHtml(timeLabel)}
</small>

<ul class="item-list">

                     ${itemsHtml}

</ul>

<div class="actions">

<button

                         type="button"

                         class="prepare-btn"

                         data-order-id="${escapeHtml(
                             order.order_id
                         )}"

                         data-status="PREPARING"

                         ${preparingDisabled
                             ? "disabled"
                             : ""}

>

                         Mark Preparing

</button>

<button

                         type="button"

                         class="ready-btn"

                         data-order-id="${escapeHtml(
                             order.order_id
                         )}"

                         data-status="READY"

                         ${readyDisabled
                             ? "disabled"
                             : ""}

>

                         Mark Ready

</button>

</div>

</article>

         `;

     }).join("");

     // DISCONNECTED WARNING

     if (!kongConnected) {

         queue.insertAdjacentHTML(

             "afterbegin",

             `<div class="connection-warning">
                 Disconnected. Showing last received orders.
                 Status updates are temporarily disabled.
</div>`
         );
     }
 }

 // =====================================================
 // INITIALIZE KITCHEN DISPLAY
 // =====================================================

 function initializeKDS() {

     const toggleInput = el("kds-toggle");

     const connectButton = el("kong-connect-btn");

     const refreshButton = el("refresh-btn");

     const queue = el("queue");

     document.title =
         "Ohms Sweet Ohm | Kitchen Display System";

     // ON / OFF SWITCH

     if (toggleInput) {

         toggleInput.addEventListener(
             "change",
             event => {

                 setKdsEnabled(event.target.checked);
             }
         );
     }

     // CONNECT KONG

     if (connectButton) {

         connectButton.addEventListener(
             "click",
             () => {

                 if (isFetching || isUpdating) return;

                 const urlInput = el("kong-url-input");

                 const pathInput = el("kong-path-input");

                 const nextUrl =
                     urlInput?.value.trim() ||
                     DEFAULT_KONG_URL;

                 try {

                     const parsed = new URL(nextUrl);

                     if (
                         !["http:", "https:"].includes(
                             parsed.protocol
                         )
                     ) {
                         throw new Error("Invalid protocol");
                     }

                     if (
                         parsed.pathname !== "/" ||
                         parsed.search ||
                         parsed.hash
                     ) {
                         throw new Error(
                             "Enter the gateway base URL only."
                         );
                     }

                 } catch {

                     alert(
                         "Enter a valid Kong Gateway base URL.\n" +
                         DEFAULT_KONG_URL
                     );

                     return;
                 }

                 kongBaseUrl = nextUrl.replace(/\/+$/, "");

                 kongQueuePath =
                     pathInput?.value.trim() ||
                     DEFAULT_KONG_PATH;

                 localStorage.setItem(
                     STORAGE_KEY_KONG_URL,
                     kongBaseUrl
                 );

                 localStorage.setItem(
                     STORAGE_KEY_KONG_PATH,
                     kongQueuePath
                 );

                 orders = [];

                 kongConnected = false;

                 kongStatusDetail =
                     "Connecting to Kong Gateway...";

                 fetchKitchenQueue(true);
             }
         );
     }

     // MANUAL REFRESH

     if (refreshButton) {

         refreshButton.addEventListener(
             "click",
             () => {

                 fetchKitchenQueue(true);
             }
         );
     }

     // ORDER BUTTONS

     if (queue) {

         queue.addEventListener(
             "click",
             event => {

                 const button = event.target.closest(
                     "button[data-order-id][data-status]"
                 );

                 if (
                     !button ||
                     button.disabled ||
                     isFetching ||
                     isUpdating
                 ) {
                     return;
                 }

                 setFulfillmentStatus(

                     button.dataset.orderId,

                     button.dataset.status
                 );
             }
         );
     }

     // INITIAL CONNECTION

     syncKongUi();

     syncToggleUi();

     updateStatistics();

     fetchKitchenQueue(true);

     // AUTOMATIC REFRESH EVERY 5 SECONDS

     setInterval(() => {

         fetchKitchenQueue(false);

     }, POLL_INTERVAL_MS);

     console.log("Ohms Sweet Ohm KDS started.");
     console.log("ERPNext:", ERPNEXT_URL);
     console.log("Kong Gateway:", kongBaseUrl);
 }

 // =====================================================
 // START WEBSITE
 // =====================================================

 if (document.readyState === "loading") {

     document.addEventListener(
         "DOMContentLoaded",
         initializeKDS
     );

 } else {

     initializeKDS();
 }
