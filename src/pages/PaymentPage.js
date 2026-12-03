import { API_BASE } from "../services/auth";
import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "../styles/pages.css";
import paymentQr from "../payment-qr.png";

const API_URL = API_BASE;

function PaymentPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const stateBooking = location.state?.booking;

  const [booking, setBooking] = useState(stateBooking || null);

  const [paymentMethod, setPaymentMethod] = useState("RAZORPAY");

  const [bankDetails, setBankDetails] = useState(null);
  const [bankLoading, setBankLoading] = useState(false);

  const [paymentLoading, setPaymentLoading] = useState(false);

  const [transactionId, setTransactionId] = useState("");
  const [paymentProof, setPaymentProof] = useState("");

  // =========================================================
  // LOAD BOOKING
  // =========================================================
  useEffect(() => {
    if (stateBooking) {
      setBooking(stateBooking);

      localStorage.setItem(
        "latestYrdBooking",
        JSON.stringify(stateBooking)
      );

      return;
    }

    try {
      const saved = localStorage.getItem("latestYrdBooking");

      if (saved) {
        const parsed = JSON.parse(saved);
        setBooking(parsed);
      }
    } catch (error) {
      console.error("Booking load error:", error);
    }
  }, [stateBooking]);

  // =========================================================
  // LOAD RAZORPAY
  // =========================================================
  useEffect(() => {
    if (window.Razorpay) {
      return;
    }

    const existingScript = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );

    if (existingScript) {
      return;
    }

    const script = document.createElement("script");

    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;

    script.onload = () => {
      console.log("Razorpay checkout loaded.");
    };

    script.onerror = () => {
      console.error("Failed to load Razorpay checkout.");
    };

    document.body.appendChild(script);
  }, []);

  // =========================================================
  // BANK DETAILS
  // =========================================================
  useEffect(() => {
    if (paymentMethod !== "BANK") {
      return;
    }

    const fetchBankDetails = async () => {
      try {
        setBankLoading(true);

        const response = await fetch(
          `${API_URL}/api/bank-details`
        );

        if (!response.ok) {
          throw new Error(
            `Bank details request failed: ${response.status}`
          );
        }

        const data = await response.json();

        console.log("Bank details:", data);

        if (Array.isArray(data) && data.length > 0) {
          setBankDetails(data[0]);
        } else if (data && !Array.isArray(data)) {
          setBankDetails(data);
        } else {
          setBankDetails(null);
        }
      } catch (error) {
        console.error("Bank details error:", error);
        setBankDetails(null);
      } finally {
        setBankLoading(false);
      }
    };

    fetchBankDetails();
  }, [paymentMethod]);

  // =========================================================
  // NO BOOKING
  // =========================================================
  if (!booking) {
    return (
      <div className="empty-state">
        <img
          src="/logo.png"
          width="80"
          height="80"
          alt="YRD TAXI"
          style={{ borderRadius: "50%", marginBottom: 12 }}
        />

        <h2>No booking to pay for</h2>

        <p>
          Book a ride first, or open “My Bookings” and choose Pay on a booking.
        </p>

        <div className="btn-row" style={{ justifyContent: "center" }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate("/")}
          >
            Book a ride
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => navigate("/booking-history")}
          >
            My Bookings
          </button>
        </div>
      </div>
    );
  }

  // =========================================================
  // NORMALIZE BOOKING DATA
  // =========================================================

  const bookingId =
    booking.id ||
    booking.bookingId ||
    booking.backendBookingId;

  const customerName =
    booking.customerName ||
    booking.fullname ||
    booking.name ||
    "";

  const customerEmail =
    booking.customerEmail ||
    booking.email ||
    "";

  const customerPhone =
    booking.customerPhone ||
    booking.mobile ||
    "";

  const pickupLocation =
    booking.pickupLocation ||
    booking.pickup ||
    "";

  const dropLocation =
    booking.dropLocation ||
    booking.drop ||
    "";

  const tripType =
    booking.tripType || "ONEWAY";

  const cabType =
    booking.cabType ||
    booking.carType ||
    "SWIFT";

  const actualDistance = Number(
    booking.distance ?? 0
  );

  const billingDistance = Number(
    booking.billingDistance ??
      booking.finalKm ??
      0
  );

  const baseFare = Number(
    booking.baseFare ?? 0
  );

  const driverBata = Number(
    booking.driverBata ?? 0
  );

  const tollFees = Number(
    booking.tollFees ?? 0
  );

  /*
   * IMPORTANT:
   * Backend totalFare is the payment amount.
   * Do not recalculate it here.
   */
  const totalFare = Number(
    booking.totalFare ??
      booking.fare ??
      booking.amount ??
      0
  );

  // =========================================================
  // RAZORPAY PAYMENT
  // =========================================================
  const makeRazorpayPayment = async () => {
    try {
      if (!bookingId) {
        alert(
          "Booking ID is missing. Please create the booking again."
        );
        return;
      }

      if (!totalFare || totalFare <= 0) {
        alert(
          "Invalid booking fare. Please create the booking again."
        );
        return;
      }

      if (!window.Razorpay) {
        alert(
          "Razorpay is still loading. Please wait a moment and try again."
        );
        return;
      }

      setPaymentLoading(true);

      // -------------------------------------------------------
      // CREATE RAZORPAY ORDER
      // -------------------------------------------------------
      const orderResponse = await fetch(
        `${API_URL}/api/payments/create-order`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            bookingId: Number(bookingId),
            amount: totalFare,
          }),
        }
      );

      if (!orderResponse.ok) {
        const errorText =
          await orderResponse.text();

        console.error(
          "Create Razorpay order failed:",
          errorText
        );

        throw new Error(
          errorText ||
            "Unable to create Razorpay order."
        );
      }

      const order =
        await orderResponse.json();

      console.log(
        "Razorpay order response:",
        order
      );

      // -------------------------------------------------------
      // SUPPORT MULTIPLE BACKEND RESPONSE NAMES
      // -------------------------------------------------------
      const razorpayKey =
        order.key ||
        order.razorpayKey ||
        order.keyId;

      const razorpayOrderId =
        order.orderId ||
        order.id ||
        order.razorpayOrderId;

      const razorpayAmount =
        Number(order.amount) ||
        Math.round(totalFare * 100);

      const razorpayCurrency =
        order.currency || "INR";

      if (!razorpayKey) {
        throw new Error(
          "Razorpay key is missing from backend response."
        );
      }

      if (!razorpayOrderId) {
        throw new Error(
          "Razorpay order ID is missing from backend response."
        );
      }

      // -------------------------------------------------------
      // RAZORPAY OPTIONS
      // -------------------------------------------------------
      const options = {
        key: razorpayKey,

        amount: razorpayAmount,

        currency: razorpayCurrency,

        name: "YRD TAXI",

        description:
          `YRD TAXI Booking #${bookingId}`,

        order_id: razorpayOrderId,

        handler: async function (response) {
          try {
            console.log(
              "Razorpay payment response:",
              response
            );

            // -------------------------------------------------
            // VERIFY PAYMENT
            // -------------------------------------------------
            const verifyResponse =
              await fetch(
                `${API_URL}/api/payments/verify`,
                {
                  method: "POST",
                  headers: {
                    "Content-Type":
                      "application/json",
                  },
                  body: JSON.stringify({
                    bookingId: Number(
                      bookingId
                    ),

                    razorpayOrderId:
                      response.razorpay_order_id,

                    razorpayPaymentId:
                      response.razorpay_payment_id,

                    razorpaySignature:
                      response.razorpay_signature,
                  }),
                }
              );

            if (!verifyResponse.ok) {
              const errorText =
                await verifyResponse.text();

              console.error(
                "Payment verification failed:",
                errorText
              );

              throw new Error(
                errorText ||
                  "Payment verification failed."
              );
            }

            const payment =
              await verifyResponse.json();

            console.log(
              "Payment verification response:",
              payment
            );

            // -------------------------------------------------
            // SAVE SUCCESSFUL PAYMENT
            // -------------------------------------------------
            const paidBooking = {
              ...booking,

              id: bookingId,

              customerName,
              customerEmail,
              customerPhone,

              pickupLocation,
              dropLocation,

              tripType,
              cabType,

              distance:
                booking.distance,

              baseFare,
              driverBata,
              tollFees,
              totalFare,

              paymentMethod:
                "RAZORPAY",

              paymentStatus:
                "SUCCESS",

              razorpayOrderId:
                response.razorpay_order_id,

              razorpayPaymentId:
                response.razorpay_payment_id,

              razorpaySignature:
                response.razorpay_signature,

              paid: true,
            };

            localStorage.setItem(
              "latestYrdBooking",
              JSON.stringify(
                paidBooking
              )
            );

            // Also save booking history
            try {
              const oldBookings =
                JSON.parse(
                  localStorage.getItem(
                    "yrdBookings"
                  ) || "[]"
                );

              const updatedBookings = [
                ...oldBookings.filter(
                  (item) =>
                    String(
                      item.id
                    ) !==
                    String(
                      bookingId
                    )
                ),
                paidBooking,
              ];

              localStorage.setItem(
                "yrdBookings",
                JSON.stringify(
                  updatedBookings
                )
              );
            } catch (historyError) {
              console.error(
                "Booking history save error:",
                historyError
              );
            }

            alert(
              "Payment Successful! 🎉"
            );

            navigate(
              "/payment-success",
              {
                state: {
                  booking:
                    paidBooking,

                  payment,
                },
              }
            );
          } catch (error) {
            console.error(
              "Payment verification error:",
              error
            );

            alert(
              error.message ||
                "Payment verification failed."
            );
          } finally {
            setPaymentLoading(false);
          }
        },

        modal: {
          ondismiss: function () {
            console.log(
              "Razorpay checkout closed."
            );

            setPaymentLoading(false);
          },
        },

        prefill: {
          name: customerName,
          email: customerEmail,
          contact: customerPhone,
        },

        notes: {
          bookingId:
            String(bookingId),

          tripType,
          cabType,
        },

        theme: {
          color: "#1976d2",
        },
      };

      // -------------------------------------------------------
      // OPEN RAZORPAY
      // -------------------------------------------------------
      const razorpay =
        new window.Razorpay(
          options
        );

      razorpay.on(
        "payment.failed",
        function (response) {
          console.error(
            "Razorpay payment failed:",
            response?.error
          );

          alert(
            response?.error
              ?.description ||
              "Payment failed."
          );

          setPaymentLoading(false);
        }
      );

      razorpay.open();
    } catch (error) {
      console.error(
        "Razorpay payment error:",
        error
      );

      alert(
        error.message ||
          "Unable to start payment."
      );

      setPaymentLoading(false);
    }
  };

  // =========================================================
  // BANK TRANSFER
  // =========================================================
  const submitBankTransfer = async () => {
    if (!bookingId) {
      alert("Booking ID is missing.");
      return;
    }

    if (!totalFare || totalFare <= 0) {
      alert("Invalid booking fare.");
      return;
    }

    if (!transactionId.trim()) {
      alert(
        "Please enter your bank transaction/reference ID."
      );
      return;
    }

    try {
      setPaymentLoading(true);

      const response = await fetch(
        `${API_URL}/api/payments/bank-transfer`,
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            bookingId: Number(
              bookingId
            ),

            transactionId:
              transactionId.trim(),

            paymentProof:
              paymentProof.trim(),
          }),
        }
      );

      if (!response.ok) {
        const errorText =
          await response.text();

        throw new Error(
          errorText ||
            "Bank payment submission failed."
        );
      }

      const payment =
        await response.json();

      const pendingBooking = {
        ...booking,

        id: bookingId,

        customerName,
        customerEmail,
        customerPhone,

        pickupLocation,
        dropLocation,

        tripType,
        cabType,

        baseFare,
        driverBata,
        tollFees,
        totalFare,

        paymentMethod:
          "BANK_TRANSFER",

        paymentStatus:
          "PENDING",

        transactionId:
          transactionId.trim(),

        paymentProof:
          paymentProof.trim(),

        paid: false,
      };

      localStorage.setItem(
        "latestYrdBooking",
        JSON.stringify(
          pendingBooking
        )
      );

      alert(
        "Bank transfer submitted successfully. YRD TAXI will verify your payment."
      );

      navigate(
        "/payment-success",
        {
          state: {
            booking:
              pendingBooking,

            payment,
          },
        }
      );
    } catch (error) {
      console.error(
        "Bank transfer error:",
        error
      );

      alert(
        error.message ||
          "Unable to submit bank transfer."
      );
    } finally {
      setPaymentLoading(false);
    }
  };

  // =========================================================
  // CASH PAYMENT
  // =========================================================
  const handleCashPayment = () => {
    if (!bookingId) {
      alert("Booking ID is missing.");
      return;
    }

    if (!totalFare || totalFare <= 0) {
      alert("Invalid booking fare.");
      return;
    }

    const cashBooking = {
      ...booking,

      id: bookingId,

      customerName,
      customerEmail,
      customerPhone,

      pickupLocation,
      dropLocation,

      tripType,
      cabType,

      baseFare,
      driverBata,
      tollFees,
      totalFare,

      paymentMethod:
        "CASH",

      paymentStatus:
        "PENDING",

      paid: false,
    };

    localStorage.setItem(
      "latestYrdBooking",
      JSON.stringify(
        cashBooking
      )
    );

    alert(
      "Cash payment selected. Payment will be collected during the ride."
    );

    navigate(
      "/payment-success",
      {
        state: {
          booking:
            cashBooking,

          payment: {
            paymentMethod:
              "CASH",

            paymentStatus:
              "PENDING",
          },
        },
      }
    );
  };

  // =========================================================
  // PAY NOW
  // =========================================================
  const handlePayNow = () => {
    if (paymentLoading) {
      return;
    }

    if (paymentMethod === "RAZORPAY") {
      makeRazorpayPayment();
      return;
    }

    if (paymentMethod === "BANK") {
      submitBankTransfer();
      return;
    }

    if (paymentMethod === "CASH") {
      handleCashPayment();
    }
  };

  // =========================================================
  // UI
  // =========================================================
  return (
    <div className="payment-page">

      <img
        src="/logo.png"
        width="90"
        alt="YRD TAXI"
      />

      <h2>
        YRD TAXI Payment
      </h2>

      <div className="fare-summary-card">

        <p>
          <b>Booking ID:</b>{" "}
          {bookingId}
        </p>

        <p>
          <b>Customer:</b>{" "}
          {customerName}
        </p>

        <p>
          <b>Pickup:</b>{" "}
          {pickupLocation}
        </p>

        <p>
          <b>Drop:</b>{" "}
          {dropLocation}
        </p>

        <p>
          <b>Trip Type:</b>{" "}
          {tripType}
        </p>

        <p>
          <b>Cab:</b>{" "}
          {cabType}
        </p>

        {booking.pickupDate && (
          <p>
            <b>
              Pickup Date &amp; Time:
            </b>{" "}
            {booking.pickupDate}{" "}
            {booking.pickupTime || ""}
          </p>
        )}

        {tripType === "ROUND" &&
          booking.returnDate && (
            <p>
              <b>Return Date:</b>{" "}
              {booking.returnDate}
            </p>
          )}

        <p>
          <b>Distance:</b>{" "}
          {actualDistance} KM
        </p>

        {tripType === "ROUND" &&
          billingDistance > 0 && (
            <p>
              <b>
                Billing Distance:
              </b>{" "}
              {billingDistance} KM
            </p>
          )}

        <hr />

        <p>
          <b>Base Fare:</b>{" "}
          ₹{baseFare.toFixed(2)}
        </p>

        <p>
          <b>Driver Bata:</b>{" "}
          ₹{driverBata.toFixed(2)}
        </p>

        <p>
          <b>Toll Fees:</b>{" "}
          ₹{tollFees.toFixed(2)}
        </p>

        <hr />

        <p className="payment-total">
          <b>Total Fare:</b>{" "}
          ₹{totalFare.toFixed(2)}
        </p>

        <hr />

        {/* =================================================
            PAYMENT METHODS
        ================================================== */}

        <div className="payment-method-section">

          <h3>
            Choose Payment Method
          </h3>

          <label className="payment-option">

            <input
              type="radio"
              name="paymentMethod"
              value="RAZORPAY"
              checked={
                paymentMethod ===
                "RAZORPAY"
              }
              onChange={(e) =>
                setPaymentMethod(
                  e.target.value
                )
              }
              disabled={paymentLoading}
            />

            💳 Razorpay / UPI / Card

          </label>

          <label className="payment-option">

            <input
              type="radio"
              name="paymentMethod"
              value="BANK"
              checked={
                paymentMethod ===
                "BANK"
              }
              onChange={(e) =>
                setPaymentMethod(
                  e.target.value
                )
              }
              disabled={paymentLoading}
            />

            🏦 Bank Transfer

          </label>

          <label className="payment-option">

            <input
              type="radio"
              name="paymentMethod"
              value="CASH"
              checked={
                paymentMethod ===
                "CASH"
              }
              onChange={(e) =>
                setPaymentMethod(
                  e.target.value
                )
              }
              disabled={paymentLoading}
            />

            💵 Cash

          </label>

        </div>

        {/* =================================================
            BANK PAYMENT
        ================================================== */}

        {paymentMethod === "BANK" && (
          <div className="bank-details">

            <h3>
              🏦 YRD TAXI Bank Details
            </h3>

            {bankLoading ? (
              <p>
                Loading bank details...
              </p>
            ) : bankDetails ? (
              <>
                <p>
                  <b>
                    Account Name:
                  </b>{" "}
                  {bankDetails.accountName ||
                    "-"}
                </p>

                <p>
                  <b>Bank:</b>{" "}
                  {bankDetails.bankName ||
                    "-"}
                </p>

                <p>
                  <b>
                    Account Number:
                  </b>{" "}
                  {bankDetails.accountNumber ||
                    "-"}
                </p>

                <p>
                  <b>IFSC:</b>{" "}
                  {bankDetails.ifscCode ||
                    "-"}
                </p>

                <p>
                  <b>Branch:</b>{" "}
                  {bankDetails.branch ||
                    "-"}
                </p>

                {bankDetails.upiId && (
                  <p>
                    <b>UPI:</b>{" "}
                    {bankDetails.upiId}
                  </p>
                )}

                {/* QR CODE */}
                <div className="qr-code-section">

                  <p>
                    <b>
                      Scan to Pay
                    </b>
                  </p>

                  <img
                    src={paymentQr}
                    alt="YRD TAXI Payment QR"
                    width="230"
                    height="230"
                    className="payment-qr"
                  />

                </div>

                {/* BANK TRANSACTION */}
                <div className="bank-payment-form">

                  <input
                    type="text"
                    placeholder="Bank Transaction / UTR ID"
                    value={transactionId}
                    onChange={(e) =>
                      setTransactionId(
                        e.target.value
                      )
                    }
                    disabled={
                      paymentLoading
                    }
                  />

                  <input
                    type="text"
                    placeholder="Payment proof / screenshot URL (optional)"
                    value={paymentProof}
                    onChange={(e) =>
                      setPaymentProof(
                        e.target.value
                      )
                    }
                    disabled={
                      paymentLoading
                    }
                  />

                </div>
              </>
            ) : (
              <p>
                Bank details unavailable.
              </p>
            )}

          </div>
        )}

        {/* =================================================
            PAY BUTTON
        ================================================== */}

        <button
          type="button"
          className="confirm-booking-btn"
          onClick={handlePayNow}
          disabled={paymentLoading}
        >
          {paymentLoading
            ? "Processing..."
            : paymentMethod ===
              "RAZORPAY"
            ? "💳 Pay Now"
            : paymentMethod ===
              "BANK"
            ? "🏦 Submit Bank Payment"
            : "💵 Confirm Cash Payment"}
        </button>

        <button
          type="button"
          className="secondary-btn"
          onClick={() => navigate("/")}
          disabled={paymentLoading}
        >
          Cancel
        </button>

      </div>
    </div>
  );
}

export default PaymentPage;
