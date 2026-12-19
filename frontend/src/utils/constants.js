export const PAGE_SIZE = 10

export const MAX_UPLOAD_MB = 5
export const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'pdf']
export const ACCEPT_ATTR = '.jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf'

export const DOCUMENT_STATUS = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
}

export const OCR_STATUS = {
  pending: 'Pending',
  success: 'Success',
  failed: 'Failed',
}

// OCR confidence colours (see OCRConfidenceBadge)
export const CONFIDENCE_HIGH = 90
export const CONFIDENCE_MEDIUM = 70

export const REJECT_REASONS = [
  'Blurry image',
  'Wrong document uploaded',
  'OCR text unreadable',
  'Expired ID',
  'Name mismatch',
  'Document number mismatch',
  'Low OCR confidence',
  'Document is cropped or incomplete',
]

export const NOTIFICATION_POLL_MS = 30000
