import { CreditCard } from 'lucide-react'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { paymentService } from '../../services/paymentService'
import { getErrorMessage } from '../../utils/errors'
import { loadRazorpay } from '../../utils/razorpay'
import Button from '../ui/Button'

export default function PayButton({ doc }) {
  const [busy, setBusy] = useState(false)

  const pay = async () => {
    setBusy(true)
    try {
      const loaded = await loadRazorpay()
      if (!loaded) {
        toast.error('Could not load the payment window. Check your internet and try again.')
        return
      }

      // 1) Our backend creates the order and decides the amount
      const order = await paymentService.createOrder(doc.id)

      // 2) Open Razorpay's checkout window
      const rzp = new window.Razorpay({
        key: order.key_id,
        order_id: order.order_id,
        amount: order.amount,
        currency: order.currency,
        name: order.name,
        description: order.description,
        prefill: order.prefill,
        theme: { color: '#4f46e5' },
        // 3) Razorpay calls this after a successful payment
        handler: (response) => {
          console.log('Razorpay response', response) // Step 8 sends this to the backend
          toast.success('Payment done! (verification comes in Step 8)')
        },
        modal: {
          ondismiss: () => toast('Payment window closed'),
        },
      })
      rzp.on('payment.failed', (response) => {
        console.log('Payment failed', response.error)
        toast.error(response.error.description || 'Payment failed')
      })
      rzp.open()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Button icon={CreditCard} loading={busy} onClick={pay}>
      Pay ₹{doc.fee / 100}
    </Button>
  )
}