import "server-only";

import { eq } from "drizzle-orm";

import { db } from "@/shared/db";
import { cart, cartItem } from "@/shared/db/schema";

/**
 * Moves a guest cart's items into the signed-in user's cart (summing quantities),
 * then deletes the guest cart. If the user has no cart yet, re-keys the guest cart.
 */
export async function mergeGuestCartIntoUser(guestId: string, userId: string): Promise<void> {
  await db.transaction(async (tx) => {
    const guestCart = await tx.query.cart.findFirst({
      where: eq(cart.guestId, guestId),
      with: { items: true },
    });
    if (!guestCart) return;

    const userCart = await tx.query.cart.findFirst({
      where: eq(cart.userId, userId),
      with: { items: true },
    });

    if (!userCart) {
      await tx.update(cart).set({ userId, guestId: null }).where(eq(cart.id, guestCart.id));
      return;
    }

    const existing = new Map(userCart.items.map((i) => [i.productId, i]));
    for (const item of guestCart.items) {
      const match = existing.get(item.productId);
      if (match) {
        await tx
          .update(cartItem)
          .set({ quantity: match.quantity + item.quantity })
          .where(eq(cartItem.id, match.id));
      } else {
        await tx.insert(cartItem).values({ cartId: userCart.id, productId: item.productId, quantity: item.quantity });
      }
    }
    await tx.delete(cart).where(eq(cart.id, guestCart.id));
  });
}
