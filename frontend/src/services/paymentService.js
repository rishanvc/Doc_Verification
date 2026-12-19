import api from './api'

export const paymentService = {
  createOrder: (documentId) =>
    api.post('/payments/create-order/', { document_id: documentId }).then((r) => r.data),
}