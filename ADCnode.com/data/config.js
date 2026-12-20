/**
 * ADCnode Store Configuration
 * Edit these values directly or use manage.html to update and export this file.
 */
window.ADCNODE_CONFIG = {
  brandName: "ADCnode",
  email: "adcnode@gmail.com",
  // Receives automatic Login / Sign Up notifications via FormSubmit (one-time activation click needed)
  notifyEndpoint: "https://formsubmit.co/ajax/adcnode@gmail.com",

  // 10-digit mobile number with country code (India: 91)
  whatsappNumber: "917010530507",
  phoneDisplay: "+91 70105 30507",

  // Default WhatsApp inquiry message
  whatsappDefaultMessage: "Hi ADCnode, I would like to enquire about a project kit.",

  // UPI ID for QR code payments
  upiId: "adcnode@pthdfc",
  upiPayeeName: "ADCnode",

  // Optional: Add a Razorpay Payment Link (e.g. "https://rzp.io/l/your-link")
  // or Razorpay Key ID (e.g. "rzp_live_xxxxxxxx") if you want card/netbanking checkout too.
  razorpayPaymentLink: "",
  razorpayKeyId: "",

  // Path to founder photo
  founderPhoto: "assets/founder.jpg",

  // Social media profile links (replace with your full profile/channel URLs when ready)
  socialLinks: {
    instagram: "https://www.instagram.com/",
    facebook: "https://www.facebook.com/",
    youtube: "https://www.youtube.com/",
    reddit: "https://www.reddit.com/",
    github: "https://github.com/"
  },

  // Supabase Authentication (Dashboard -> Project Settings -> API)
  // Uses the public Project URL and modern Publishable Key (NEVER service_role key).
  supabase: {
    url: "https://jbcotqjogjkprcghvnwe.supabase.co",
    anonKey: "sb_publishable_EtDCAECD5-Ga9Kk_xr1FpQ_oqwmC10N"
  }
};
