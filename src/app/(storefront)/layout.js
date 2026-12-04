import { cookies } from 'next/headers';
import { cartCookie, parseCart } from '../../components/Products/cartData';
import { readAccountCart } from '../../lib/accountCart';
import { readAccountWeeklyBasket } from '../../lib/accountWeeklyBasket';
import { readAccountMenu } from '../../lib/accountMenu';
import { AccountCartProvider } from '../../components/modals/AccountCartProvider';
import { AccountWeeklyBasketProvider } from '../../components/modals/AccountWeeklyBasketProvider';
import { partnerSessionCookie } from '../../lib/partnerBackend';
import Navbar from '../../components/Navbar';
import BottomNavbar from '../../components/modules/BottomNavbar';

import { readCatalog, readProductImageMap } from '../../components/Products/catalog-data';
import { CatalogProvider } from '../../components/Products/CatalogProvider';

export default async function StorefrontLayout({ children }) {
  const jar = await cookies();
  const token = jar.get(partnerSessionCookie)?.value;
  const [catalog, accountCart, weeklyBasket, accountMenu] = await Promise.all([
    readCatalog(),
    token ? readAccountCart(token) : null,
    token ? readAccountWeeklyBasket(token) : null,
    token ? readAccountMenu(token) : null,
  ]);
  const session = Boolean(accountMenu?.profile || accountCart);
  const initialCart = parseCart(jar.get(cartCookie)?.value);
  const activeCartItems = accountCart ? accountCart.items ?? [] : initialCart;
  const productImages = await readProductImageMap(activeCartItems.map(item => item.productId));
  return (
    <AccountCartProvider initial={accountCart}>
      <AccountWeeklyBasketProvider initial={weeklyBasket}>
      <CatalogProvider value={{ ...catalog, initialCart, currencyPreference: accountMenu?.profile?.currencyPreference || 'KARSA', rateTomanPerKarsha: accountMenu?.profile?.rateTomanPerKarsha ?? null }}>
        <Navbar session={session} profile={accountMenu?.profile} wallet={accountMenu?.wallet} productImages={productImages} />
        <main>{children}</main>
        <BottomNavbar session={session} profile={accountMenu?.profile} wallet={accountMenu?.wallet} />
      </CatalogProvider>
      </AccountWeeklyBasketProvider>
    </AccountCartProvider>
  );
}
