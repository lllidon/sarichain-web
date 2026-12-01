import PaymentLandingClient from '../../../../components/Payments/PaymentLandingClient';

export const metadata = {
  title: 'درگاه پرداخت آزمایشی | دهات',
  robots: { index: false, follow: false },
};

export default async function TestGatewayPage({ params }) {
  const { token } = await params;
  return <PaymentLandingClient token={token} />;
}
