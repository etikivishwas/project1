const express =
  require("express");

const {
  getVendorById,
  createVendorBooking,
  recordVendorInteraction,
} = require(
  "../controllers/vendorPublicController.js"
);

const authenticateUser =
  require(
    "../middleware/authMiddleware.js"
  );

const router =
  express.Router();

router.post(
  "/:vendorId/interactions",
  authenticateUser,
  recordVendorInteraction
);

router.post(
  "/:vendorId/bookings",
  authenticateUser,
  createVendorBooking
);

router.get(
  "/:vendorId",
  getVendorById
);

module.exports = router;