# Logistics Web Integration

The partner workspace consumes the backend logistics subsystem through /logistics/driver/offers and /logistics/driver/shipments/:id/accept.

The Activities page continues to load the existing transport and marketplace order feeds. It additionally loads the logistics feed and displays:
- consolidated missions available to the current approved vehicle;
- accepted consolidated missions;
- the existing per-order pickup and customer-delivery actions for each assigned order.

Single marketplace orders continue to use the existing server action and /web/workspace/driver/orders route. The backend filters and validates that route using the same logistics matching service, so the legacy UI cannot bypass vehicle rules.

The customer checkout supports pickup_at_farm. When no destination address is selected, the delivery-options endpoint returns the zero-fee producer pickup option. When a destination is selected, it is included alongside priced delivery methods. Checkout omits the destination address for farm pickup.

For farm pickup, the customer confirms receipt from the order detail page after the seller marks the order ready. The confirmation calls POST /web/orders/:orderId/confirm-pickup; the backend completes settlement without a driver payout.

Consolidation savings are not refunded to the customer. The backend keeps the original checkout freight and allocates the combined driver cost and logistics margin per order.
