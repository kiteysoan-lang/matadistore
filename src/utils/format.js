export function formatPhone(phone = '') {
  return phone.replace(/[^\d+]/g, '');
}

export function orderStatusLabel(status) {
  return {
    pending_shop: 'En attente de la boutique',
    preparing: 'En préparation',
    out_for_delivery: 'En livraison',
    delivered: 'Livrée',
    cancelled: 'Annulée'
  }[status] || status;
}
