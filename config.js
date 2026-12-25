/* ==========================================================================
   Paisa Kredited — Central Live Server & App Configuration
   --------------------------------------------------------------------------
   Change values ONLY in this file when moving from GitHub Demo -> Live Server!
   Because the mobile app (PWA / APK) loads from your live URL, updating this
   file updates both Browser Panel & Mobile App automatically—no APK rebuild.
   ========================================================================== */

window.PAISA_KREDITED_CONFIG = {
  // Brand & Company
  companyName: 'Paisa Kredited',
  brandName: 'paisakredited.',

  // Toggle to true once your live backend web server API is ready
  ENABLE_LIVE_SERVER: false,

  // Your live backend API base URL (used by both Website & Mobile App)
  // Example: 'https://api.paisakredited.com'
  API_BASE_URL: '',

  // Live API Endpoints (called automatically when ENABLE_LIVE_SERVER = true)
  ENDPOINTS: {
    sendOtp: '/api/auth/send-otp',
    verifyOtp: '/api/auth/verify-otp',
    getApplication: '/api/application',       // GET  /api/application/:mobileOrId
    uploadDocument: '/api/documents/upload',  // POST multipart/form-data
    deleteDocument: '/api/documents/delete',  // POST { applicationId, docId }
    saveApplication: '/api/application/save', // POST applicant details
    bankOffers: '/api/offers'                 // POST profile -> matched bank offers
  },

  // Direct Android APK file hosted right in this GitHub repository (no Play Store needed!)
  // Automatically opens full-screen via /.well-known/assetlinks.json
  APK_DOWNLOAD_URL: './downloads/PaisaKredited.apk',

  // WhatsApp Channel shown on Thank You page after ₹999 payment success
  WHATSAPP_CHANNEL_URL: 'https://whatsapp.com/channel/0029VaExamplePaisaKredited',

  // Optional Razorpay public key for live ₹999 checkout
  RAZORPAY_KEY_ID: 'rzp_test_XXXXXXXXXXXXXX',

  // Pricing
  AGENT_PLAN_FEE: 999
};
