const test = require("node:test");
const assert = require("node:assert/strict");
const { CartItem, Cart, round2 } = require("../cart");

const item = (sku = "SKU-1", name = "Keyboard", price = 100, qty = 1) =>
    new CartItem(sku, name, price, qty);

test("CartItem: створення коректного товару та qty за замовчуванням", () => {
    const product = new CartItem("SKU-1", "Keyboard", 100);
    assert.equal(product.sku, "SKU-1");
    assert.equal(product.qty, 1);
    assert.equal(product.lineTotal, 100);
});

test("CartItem: відхиляє некоректний SKU", () => {
    assert.throws(() => new CartItem("", "Keyboard", 100), /SKU/);
    assert.throws(() => new CartItem(12, "Keyboard", 100), /SKU/);
});

test("CartItem: відхиляє некоректну назву", () => {
    assert.throws(() => new CartItem("SKU-1", "", 100), /Name/);
    assert.throws(() => new CartItem("SKU-1", null, 100), /Name/);
});

test("CartItem: відхиляє некоректну ціну", () => {
    for (const price of ["100", 0, -1, NaN, Infinity]) {
        assert.throws(() => new CartItem("SKU-1", "Keyboard", price), /unitPrice/);
    }
});

test("CartItem: відхиляє некоректну кількість", () => {
    for (const qty of [0, -1, 1.5, "2", NaN]) {
        assert.throws(() => new CartItem("SKU-1", "Keyboard", 100, qty), /qty/);
    }
});

test("Cart.addItem: додає CartItem", () => {
    const cart = new Cart();
    const product = item();
    cart.addItem(product);
    assert.equal(cart.items.length, 1);
    assert.equal(cart.items[0], product);
});

test("Cart.addItem: не приймає об'єкт, який не є CartItem", () => {
    const cart = new Cart();
    assert.throws(() => cart.addItem({ sku: "SKU-1" }), /CartItem/);
    assert.throws(() => cart.addItem(null), /CartItem/);
});

test("Cart.addItem: об'єднує однакові SKU", () => {
    const cart = new Cart();
    cart.addItem(item("SKU-1", "Keyboard", 100, 2));
    cart.addItem(item("SKU-1", "Keyboard", 100, 3));
    assert.equal(cart.items.length, 1);
    assert.equal(cart.items[0].qty, 5);
});

test("Cart.updateQty: змінює кількість", () => {
    const cart = new Cart();
    cart.addItem(item());
    cart.updateQty("SKU-1", 4);
    assert.equal(cart.items[0].qty, 4);
});

test("Cart.updateQty: відхиляє невалідні значення кількості", () => {
    const cart = new Cart();
    cart.addItem(item());
    for (const qty of [0, -1, 1.5, "2", NaN]) {
        assert.throws(() => cart.updateQty("SKU-1", qty), /newQty/);
    }
});

test("Cart.updateQty: помилка для неіснуючого SKU", () => {
    assert.throws(() => new Cart().updateQty("UNKNOWN", 2), /Item not found/);
});

test("Cart.removeItem: видаляє товар", () => {
    const cart = new Cart();
    cart.addItem(item());
    cart.removeItem("SKU-1");
    assert.equal(cart.items.length, 0);
});

test("Cart.removeItem: помилка для неіснуючого SKU", () => {
    assert.throws(() => new Cart().removeItem("UNKNOWN"), /Item not found/);
});

test("getSubtotal: рахує суму кількох товарів", () => {
    const cart = new Cart();
    cart.addItem(item("SKU-1", "Keyboard", 100, 2));
    cart.addItem(item("SKU-2", "Mouse", 50, 3));
    assert.equal(cart.getSubtotal(), 350);
});

test("getSubtotal: порожній кошик повертає 0", () => {
    assert.equal(new Cart().getSubtotal(), 0);
});

test("applyPromo: застосовує валідний промокод", () => {
    const cart = new Cart();
    cart.addItem(item());
    cart.applyPromo(" sale10 ");
    assert.deepEqual(cart.appliedPromo, { code: "SALE10", percent: 10 });
    assert.equal(cart.getTotal(), 90);
});

test("applyPromo: відхиляє порожній або не-рядковий промокод", () => {
    const cart = new Cart();
    assert.throws(() => cart.applyPromo(""), /Promo code/);
    assert.throws(() => cart.applyPromo("  "), /Promo code/);
    assert.throws(() => cart.applyPromo(null), /Promo code/);
});

test("applyPromo: відхиляє невідомий промокод", () => {
    assert.throws(() => new Cart().applyPromo("UNKNOWN"), /Invalid promo code/);
});

test("applyPromo: відхиляє конфігурацію промокоду понад 100%", () => {
    const cart = new Cart({ promoCodes: { INVALID150: 150 } });
    assert.throws(() => cart.applyPromo("INVALID150"), /range 0..100/);
});

test("applyPromo: відхиляє нечислову та нескінченну конфігурацію", () => {
    const cart = new Cart({ promoCodes: { BAD_NAN: NaN, BAD_TEXT: "10", BAD_INF: Infinity } });
    for (const code of ["BAD_NAN", "BAD_TEXT", "BAD_INF"]) {
        assert.throws(() => cart.applyPromo(code), /range 0..100/);
    }
});

test("getTotal: знижка 100% дає 0", () => {
    const cart = new Cart();
    cart.addItem(item("SKU-1", "Keyboard", 125.5, 2));
    cart.applyPromo("FREE100");
    assert.equal(cart.getTotal(), 0);
});

test("getTotal: повертає subtotal без промокоду з округленням", () => {
    const cart = new Cart();
    cart.addItem(item("SKU-1", "Keyboard", 12.345));
    assert.equal(cart.getTotal(), 12.35);
});

test("getTotal та round2: округлення до двох знаків", () => {
    assert.equal(round2(10.126), 10.13);
    assert.equal(round2(10.124), 10.12);
    assert.equal(round2(10), 10);
    const cart = new Cart();
    cart.addItem(item("SKU-1", "Keyboard", 19.999));
    assert.equal(cart.getTotal(), 20);
});
