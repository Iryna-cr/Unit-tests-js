class CartItem {
    constructor(sku, name, unitPrice, qty = 1) {
        if (typeof sku !== "string" || sku.trim() === "") throw new Error("SKU is required");
        if (typeof name !== "string" || name.trim() === "") throw new Error("Name is required");
        if (typeof unitPrice !== "number" || !Number.isFinite(unitPrice) || unitPrice <= 0) {
            throw new Error("unitPrice must be a finite number greater than 0");
        }
        if (!Number.isInteger(qty) || qty <= 0) throw new Error("qty must be a positive integer");

        this.sku = sku;
        this.name = name;
        this.unitPrice = unitPrice;
        this.qty = qty;
    }

    get lineTotal() {
        return this.unitPrice * this.qty;
    }
}

class Cart {
    constructor(pricing = {}) {
        this.items = [];
        this.pricing = {
            promoCodes: {
                SALE10: 10,
                FREE100: 100,
                SPRING5: 5,
                ...(pricing.promoCodes || {}),
            },
        };
        this.appliedPromo = null;
    }

    addItem(item) {
        if (!(item instanceof CartItem)) throw new Error("item must be CartItem");

        const existingItem = this.items.find((cartItem) => cartItem.sku === item.sku);
        if (existingItem) {
            existingItem.qty += item.qty;
            return;
        }
        this.items.push(item);
    }

    updateQty(sku, newQty) {
        if (!Number.isInteger(newQty) || newQty <= 0) {
            throw new Error("newQty must be a positive integer");
        }
        const item = this.items.find((cartItem) => cartItem.sku === sku);
        if (!item) throw new Error("Item not found");
        item.qty = newQty;
    }

    removeItem(sku) {
        const index = this.items.findIndex((cartItem) => cartItem.sku === sku);
        if (index === -1) throw new Error("Item not found");
        this.items.splice(index, 1);
    }

    getSubtotal() {
        return this.items.reduce((sum, item) => sum + item.lineTotal, 0);
    }

    applyPromo(code) {
        if (typeof code !== "string" || code.trim() === "") {
            throw new Error("Promo code must be a non-empty string");
        }
        const normalizedCode = code.trim().toUpperCase();
        const percent = this.pricing.promoCodes[normalizedCode];
        if (percent == null) throw new Error("Invalid promo code");
        if (typeof percent !== "number" || !Number.isFinite(percent) || percent < 0 || percent > 100) {
            throw new Error("Configured promo must be a finite number in range 0..100");
        }
        this.appliedPromo = { code: normalizedCode, percent };
    }

    getTotal() {
        const subtotal = this.getSubtotal();
        if (!this.appliedPromo) return round2(subtotal);

        const discount = subtotal * (this.appliedPromo.percent / 100);
        const finalTotal = subtotal - discount;
        return round2(finalTotal < 0 ? 0 : finalTotal);
    }
}

function round2(number) {
    return Math.round(number * 100) / 100;
}

module.exports = { CartItem, Cart, round2 };
