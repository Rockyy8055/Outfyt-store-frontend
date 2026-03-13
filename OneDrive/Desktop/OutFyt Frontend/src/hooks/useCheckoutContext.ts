import { useShopStore } from '../store/shopStore';
import { useAddressStore } from '../store/addressStore';
import { useCartStore } from '../store/cartStore';

export const useCheckoutContext = () => {
  const selectedShop = useShopStore((s) => s.selectedShop);
  const selectedAddressId = useAddressStore((s) => s.selectedAddressId);
  const addresses = useAddressStore((s) => s.addresses);
  const currentLocation = useAddressStore((s) => s.currentLocation);
  const cartItems = useCartStore((s) => s.items);

  const selectedAddress = addresses.find((a) => a.id === selectedAddressId) ?? currentLocation;

  return {
    selectedShop,
    selectedAddress,
    cartItems,
    isCheckoutValid: !!selectedShop && !!selectedAddress && cartItems.length > 0,
  };
};
