import { x, t, bangla, normalize, translate, latin } from "./i18n.js";
import { useState as S } from "./ui.js";
import { form, date, Photo, pack, I } from "./app.js";
import { totals, round } from "./math.js";
import qr from "./qr.js";
async function scan(done) {
  const dialog = document.createElement("dialog"),
    video = document.createElement("video"),
    stop = document.createElement("button");
  let stream;
  stop.textContent = t("Stop scanning");
  stop.onclick = () => dialog.close();
  video.playsInline = true;
  video.style.width = "min(80vw,450px)";
  dialog.append(video, stop);
  document.body.append(dialog);
  dialog.showModal();
  try {
    const detector = new BarcodeDetector();
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" } },
    });
    video.srcObject = stream;
    await video.play();
    while (dialog.open) {
      let [hit] = await detector.detect(video);
      if (hit && dialog.open) {
        done(hit.rawValue);
        break;
      }
      await new Promise((r) => setTimeout(r, 150));
    }
  } catch {
    alert(t("Camera unavailable. Enter the code or use a USB scanner."));
  } finally {
    stream?.getTracks().forEach((t) => t.stop());
    dialog.remove();
  }
}
const camera = "BarcodeDetector" in window && navigator.mediaDevices;
export function Print({ id }) {
  function print(thermal) {
    document
      .querySelectorAll(".printing")
      .forEach((n) => n.classList.remove("printing"));
    document.getElementById(id).classList.add("printing");
    document.body.classList.toggle("thermal", thermal);
    window.print();
  }
  return x`<button onClick=${() => print(false)}>Print / PDF</button><button onClick=${() => print(true)}>80 mm</button>`;
}
export function Operations(props) {
  const { d, get, send, add, tab, money } = props,
    [q, Q] = S(""),
    [filter, Filter] = S("All"),
    [limit, Limit] = S(8),
    [receipt, paidNotice] = S("");
  const picker = d.me.role === "picker",
    cash = d.me.role === "cashier",
    admin = d.me.role === "admin",
    client = d.me.role === "customer";
  if (tab === "Shift")
    return x`<section><h2>Cash collected · ${money(d.expected)}</h2><form onSubmit=${(e) => send("shift", form(e))}><label>Counted cash<input type="number" step=".01" required name="counted"/></label><button>Close shift</button></form>${d.shifts.map((s) => x`<p>${date(s.at)} · Variance ${money(s.counted - s.expected)}</p>`)}</section>`;
  const queue = d.orders
    .filter(
      (o) => !cash || (tab === "Checkout" ? o.status === "Ready" : o.payment),
    )
    .filter(
      (o) => !q || String(o.id) === q || o.qr === q || "SB-" + o.id === q,
    );
  const orders = queue.filter(
    (o) =>
      filter === "All" ||
      filter === o.status ||
      (filter === "Unread" && o.unread) ||
      (filter === "Return requests" &&
        o.returns?.some((r) => r.status === "Requested")),
  );
  const filters = [
    "All",
    ...(client ? ["Unread"] : []),
    ...(admin ? ["Return requests"] : []),
    ...new Set([
      ...queue.map((o) => o.status),
      ...(["All", "Unread", "Return requests"].includes(filter)
        ? []
        : [filter]),
    ]),
  ];
  return x`<div class="between"><h2>${tab} · ${orders.length}</h2><input type="search" placeholder="Order number or QR scanner" value=${q} onInput=${(e) => Q(latin(e.target.value.trim()))}/>${cash && camera && x`<button onClick=${() => scan(Q)}>Scan QR</button>`}</div>
${
  receipt &&
  cash &&
  tab === "Checkout" &&
  x`<section role="status">${receipt} <button onClick=${() => {
    Q(receipt.split(" ")[0]);
    props.go("Transactions");
  }}>View receipt</button></section>`
}
<div class="filters">${filters.map(
    (f) =>
      x`<button class=${filter === f ? "primary" : ""} onClick=${() => {
        Filter(f);
        Limit(8);
      }}>${f}</button>`,
  )}</div>
${!orders.length && x`<p>No matching orders</p>`}
${orders.slice(0, limit).map(
  (o) =>
    x`<${Order} key=${o.id} ...${props} paidNotice=${(v) => {
      paidNotice(v);
      Filter("All");
      Q("");
    }} o=${o} picker=${picker} cash=${cash} client=${client} admin=${admin}/>`,
)}${orders.length > limit && x`<button onClick=${() => Limit(limit + 8)}>Show more</button>`}`;
}
function Order({
  paidNotice,
  o,
  picker,
  cash,
  client,
  admin,
  send,
  d,
  money,
  get,
  add,
}) {
  const [method, M] = S("Cash"),
    [returning, Return] = S(false),
    [received, A] = S(""),
    [alt, V] = S({});
  let { total, tax, saving } = totals(o.lines),
    status = o.status,
    paid = o.payment,
    qty = o.lines.filter((l) => l.state === "Collected").length,
    qrCode = qr(0, "M");
  if (client && o.qr) {
    qrCode.addData(o.qr);
    qrCode.make();
  }
  const QReceipt = (id, n) => {
    paidNotice("SB-" + id + " recorded · Change " + money(n));
  };
  const act = (a, b = {}, cb) => send(a, { oid: o.id, ...b }, cb),
    btn = (label, a, b) =>
      x`<button class="primary" onClick=${() => act(a, b)}>${label}</button>`;
  return x`<section class=${"ticket " + (cash && !paid ? "pos" : "")} id=${"o" + o.id}><div class="bill"><div class="between"><h2>SmartBazar · ${paid ? "Receipt" : "Order"} SB-${o.id}</h2><mark class=${"state " + status}>${status}</mark></div>
<small>${date(o.created)} · Customer #${o.uid} · ${sumQty(o.lines)} packs · Substitution ${o.preference}</small>
${admin && status === "Confirmed" && x`<form class="assign" onSubmit=${(e) => act("assign", form(e))}><select name="picker" required aria-label="Picker"><option value="">Select an active picker</option>${d.users.filter((u) => u.role === "picker" && u.active).map((u) => x`<option value=${u.id}>${u.name}</option>`)}</select><button>Assign picker</button></form>`}
${admin && o.picker && x`<p>Picker · ${d.users.find((u) => u.id === o.picker)?.name}</p>`}
${admin && ["Assigned", "Picking"].includes(status) && btn("Release picker", "release")}
${client && o.unread && btn("Mark as read", "read")}
${client && x`<ol class="timeline">${o.history.map((h) => x`<li title=${date(h.at)}>${h.status}</li>`)}</ol>`}
${picker && x`<p>${Date.now() - o.created > 900000 && ["Confirmed", "Assigned", "Picking", "Approval"].includes(status) ? "Priority · " : ""}${qty} of ${o.lines.length} collected <progress max=${o.lines.length} value=${o.lines.filter((l) => l.state !== "Open").length}/></p>`}
${o.lines.map((l) => {
  const p = get(l.pid),
    line = l.id,
    s = get(l.suggestion);
  return x`<div class="row" key=${line}><${Photo} p=${p}/><div class="grow"><b>${l.name} × ${l.qty}</b> · ${l.state}<p>${l.original ? "Replaced " + l.original + " · " : ""}${l.brand || p?.brand} · ${l.unit ? pack(l) : p && pack(p)} · ${money(l.price)} each · Discount ${money(l.discount * l.qty)}</p>
${picker && p && x`<b>Aisle ${p.aisle} · Shelf ${p.shelf} · ${p.barcode}</b>`}
${s && x`<p>Suggested · ${s.name} ${s.brand} · ${money(s.price - s.discount)} ${client && x`${btn("Approve", "approve", { line })}${btn("Decline", "reject", { line })}`}</p>`}</div>
<strong>${money(l.qty * (l.price - l.discount))}</strong>
${
  cash &&
  status === "Ready" &&
  l.qty > 0 &&
  !o.campaign &&
  x`<button onClick=${() => {
    let n = prompt(t("Verified quantity (reduce only)"), l.qty);
    if (n) act("adjust", { line, qty: latin(n) });
  }}>Adjust</button>`
}
${
  picker &&
  status === "Picking" &&
  l.state === "Open" &&
  x`<div><form onSubmit=${(e) => {
    let b = form(e);
    act("collect", { line, ...b, barcode: latin(b.barcode).trim() });
  }}>${
    camera &&
    x`<button type="button" onClick=${(e) => {
      const field = e.currentTarget.form.elements.barcode;
      scan((v) => (field.value = v));
    }}>Scan product</button>`
  }<input name="barcode" placeholder="Scan or enter barcode" required/>${p.unit === "g" && !o.campaign && x`<input name="weight" type="number" placeholder="Actual grams (optional)"/>`}<button class="primary">Collect</button></form>
${o.preference !== "Never" && !o.campaign && x`<select aria-label="Substitute" onChange=${(e) => V({ ...alt, [line]: +e.target.value })}><option value="">No replacement</option>${d.products.filter((z) => z.id !== p.id && z.available >= l.qty && p.category === z.category && p.unit === z.unit && p.size === z.size && (o.preference !== "Allow" || (p.name.toLowerCase() === z.name.toLowerCase() && z.price - z.discount <= l.price - l.discount))).map((z) => x`<option value=${z.id}>${z.name} · ${z.brand}</option>`)}</select>`}
<button onClick=${() => act("missing", { line, alt: alt[line] })}>Unavailable</button></div>`
}</div>`;
})}
<div class="between"><p>Discount ${money(saving)} · Tax ${money(tax)}</p><h2>${paid ? "Paid" : "Estimate"} ${money(total)}</h2></div>
${paid && x`<p>${date(paid.at)} · Cashier #${paid.cashier} · ${paid.method} · Recorded demo payment ${paid.received != null && paid.cash ? x`<span> · Cash ${money(paid.received)} · Change ${money(paid.changeDue)} · Electronic ${money(paid.total - paid.cash)}</span>` : ""}</p>`}
<div class="tools">${client && x`<img width="135" alt="Order QR" src=${qrCode.createDataURL(4)}/>${!paid && status !== "Cancelled" && x`<p>Show this code at checkout when ready.</p>`}<button onClick=${() => add(o.lines.filter((l) => l.qty).map((l) => ({ ...l, qty: Math.ceil(l.qty) })))}>Reorder</button>`}
${!picker && (!cash || paid) && x`<${Print} id=${"o" + o.id}/>`}
${(client || admin) && !paid && status !== "Cancelled" && btn("Cancel order", "cancel")}
${picker && (status === "Confirmed" ? btn("Accept order", "claim") : status === "Assigned" ? btn("Start picking", "start") : status === "Picking" ? btn("Ready for checkout", "ready") : null)}
${cash && paid && status === "Completed" && !o.returns.some((r) => r.status === "Requested") && x`<button onClick=${() => Return(!returning)}>Request refund</button>`}
</div>
${
  returning &&
  x`<form onSubmit=${(e) => {
    const b = form(e);
    const items = o.lines
      .filter((l) => +b[l.id] > 0)
      .map((l) => ({ line: l.id, qty: +b[l.id] }));
    act(
      "refund",
      { reason: b.reason, items: o.campaign ? undefined : items },
      () => Return(false),
    );
  }}>
<b>${o.campaign ? "Campaign orders require a full return" : "Return quantities"}</b>
${!o.campaign && o.lines.filter((l) => l.qty > l.returned).map((l) => x`<label>${l.name} · ${round(l.qty - l.returned)}<input type="number" name=${l.id} min="0" max=${round(l.qty - l.returned)} step=".01" defaultValue="0"/></label>`)}
<label>Return reason<input name="reason" required/></label><button class="primary">Submit request</button></form>`
}
${o.returns?.map(
  (
    r,
  ) => x`<div class="return"><b>${r.status} · ${money(r.amount)}</b><p>${r.reason}</p>${r.items.map((i) => x`<span>${o.lines.find((l) => l.id === i.line)?.name} × ${i.qty} </span>`)}
${admin && r.status === "Requested" && x`<div class="tools">${btn("Receive return & refund", "return", { request: r.id })}<button onClick=${() => act("declineReturn", { request: r.id })}>Decline</button></div>`}</div>`,
)}
</div><div class="settlement">
${cash && !paid && !o.campaign && x`<form class="coupon" onSubmit=${(e) => act("coupon", form(e))}><input name="code" placeholder="Approved coupon" required/><button>Apply coupon</button></form>`}

${
  cash &&
  !paid &&
  x`<form onSubmit=${(e) => {
    e.preventDefault();
    act("pay", { method, cash: received, expected: total }, (n) => {
      QReceipt(o.id, n);
    });
  }}><strong class="balance">${money(total)}</strong><small>Simulated payment</small><select onChange=${(e) => M(e.target.value)}>${["Cash", "Card", "bKash", "Nagad", "Mixed"].map((m) => x`<option value=${m} selected=${method === m}>${m}</option>`)}</select>${["Cash", "Mixed"].includes(method) && x`<label>Cash received<input required type="number" step=".01" value=${received} onInput=${(e) => A(latin(e.target.value))}/>${method === "Cash" ? "Change " + money(Math.max(0, received - total)) : "Card balance " + money(total - received)}</label>`}<button class="primary">Record ${money(total)}</button></form>`
}</div></section>`;
}
function sumQty(a) {
  return round(a.reduce((s, l) => s + l.qty, 0));
}
