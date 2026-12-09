
import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import "../styles/invoice.css";
import { API_BASE, getRole, getUser } from "../services/auth";
import { normalizeMobile } from "../utils/phone";

const API_URL = `${API_BASE}/api/bookings`;

// Admins see every booking; customers only their own (the server decides:
// linked to their account, or made with their email or verified mobile).
function bookingsUrlForCurrentUser() {
  return getRole() === "ADMIN" ? API_URL : `${API_URL}/mine`;
}

const sameEmail = (a, b) =>
  String(a ?? "").trim().toLowerCase() !== "" &&
  String(a ?? "").trim().toLowerCase() === String(b ?? "").trim().toLowerCase();

// Bookings cached in this browser may be anyone's: a customer only keeps those
// made with their own email or mobile.
function onlyMine(list) {
  if (getRole() === "ADMIN") return list;
  const user = getUser();
  const myPhone = normalizeMobile(user?.phone);
  return list.filter(
    (b) =>
      sameEmail(b.customerEmail ?? b.email, user?.email) ||
      (myPhone && normalizeMobile(b.customerPhone ?? b.mobile ?? b.phone) === myPhone)
  );
}

// Bookings saved in this browser are shared by everyone who used it (guests and
// other accounts) — always pass the result through onlyMine().
function readLocalBookings() {
  try {
    const stored = JSON.parse(localStorage.getItem("yrdBookings") || "[]");
    const latest = JSON.parse(
      localStorage.getItem("latestYrdBooking") || "null"
    );

    const list = Array.isArray(stored) ? [...stored] : [];

    if (latest) {
      const latestId = latest.id ?? latest.bookingId;
      const exists = list.some(
        (b) =>
          latestId != null &&
          String(b.id ?? b.bookingId) === String(latestId)
      );

      if (!exists) list.push(latest);
    }

    return list;
  } catch (error) {
    console.error("Unable to read local bookings:", error);
    return [];
  }
}

function normalizeBooking(b, index = 0) {
  const baseFare = Number(b.baseFare ?? 0);
  const driverBata = Number(b.driverBata ?? 0);
  const tollFees = Number(b.tollFees ?? 0);

  const suppliedFare = Number(
    b.totalFare ?? b.totalAmount ?? b.fare ?? 0
  );

  // Use the backend total when available; otherwise calculate the breakdown.
  const fare =
    suppliedFare > 0
      ? suppliedFare
      : baseFare + driverBata + tollFees;

  const rawPaymentStatus =
    b.paymentStatus ?? b.payment?.paymentStatus ?? b.payment?.status;

  const paymentStatus =
    b.paid === true ||
    ["PAID", "SUCCESS", "COMPLETED"].includes(
      String(rawPaymentStatus ?? "").toUpperCase()
    )
      ? "PAID"
      : String(rawPaymentStatus ?? "PENDING").toUpperCase();

  return {
    ...b,
    bookingId:
      b.bookingId ?? b.id ?? b.backendBookingId ?? `LOCAL-${index + 1}`,
    customerName: b.customerName ?? b.fullname ?? b.name ?? "-",
    mobile: b.customerPhone ?? b.mobile ?? b.phone ?? "-",
    email: b.customerEmail ?? b.email ?? "-",
    pickup: b.pickupLocation ?? b.pickup ?? "-",
    drop: b.dropLocation ?? b.drop ?? "-",
    tripType: b.tripType ?? "-",
    carType: b.cabType ?? b.carType ?? "-",
    driver: b.driverName ?? b.driver?.name ?? "-",
    driverPhone: b.driverPhone ?? b.driver?.phone ?? "-",
    cabNumber: b.cabNumber ?? b.vehicleNumber ?? "-",
    distance: Number(b.distance ?? b.actualDistance ?? 0),
    baseFare,
    driverBata,
    tollFees,
    fare,
    paymentMethod: b.paymentMethod ?? b.payment?.paymentMethod ?? "-",
    paymentStatus,
    status: b.status ?? "REQUESTED",
    bookingDate:
      b.bookingDate ?? b.createdAt ?? b.bookingTime ?? b.pickupDate ?? "-",
  };
}

function money(value) {
  return `₹${Number(value ?? 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function escapeHtml(value) {
  return String(value ?? "-").replace(/[&<>"']/g, (character) =>
    ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[character]
  );
}

function invoiceRows(b) {
  return [
    ["Booking ID", b.bookingId],
    ["Customer Name", b.customerName],
    ["Mobile", b.mobile],
    ["Email", b.email],
    ["Pickup", b.pickup],
    ["Drop", b.drop],
    ["Trip Type", b.tripType],
    ["Cab Type", b.carType],
    ["Distance", `${b.distance} KM`],
    ["Driver", b.driver],
    ["Driver Phone", b.driverPhone],
    ["Cab Number", b.cabNumber],
    ["Payment Method", b.paymentMethod],
    ["Payment Status", b.paymentStatus],
    ["Booking Status", b.status],
    ["Booking Date", b.bookingDate],
    ["Base Fare", money(b.baseFare)],
    ["Driver Bata", money(b.driverBata)],
    ["Toll Fees", money(b.tollFees)],
    ["Total Fare", money(b.fare)],
  ];
}

function InvoicePage() {
  const [bookings, setBookings] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [apiWarning, setApiWarning] = useState("");
  const [pdfLoading, setPdfLoading] = useState(null);

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    setApiWarning("");

    const localBookings = onlyMine(readLocalBookings());

    try {
      const response = await axios.get(bookingsUrlForCurrentUser());
      const data = response.data;

      const serverBookings = Array.isArray(data)
        ? data
        : Array.isArray(data?.content)
          ? data.content
          : Array.isArray(data?.data)
            ? data.data
            : Array.isArray(data?.bookings)
              ? data.bookings
              : null;

      if (!serverBookings) {
        throw new Error("Unexpected booking API response");
      }

      // Local copies are loaded first; database records take priority.
      const merged = new Map();

      localBookings.forEach((booking, index) => {
        const normalized = normalizeBooking(booking, index);
        const key = String(normalized.bookingId);
        merged.set(key, normalized);
      });

      // Already only this customer's (server-side check).
      serverBookings.forEach((booking, index) => {
        const normalized = normalizeBooking(booking, index);
        const key = String(normalized.bookingId);
        merged.set(key, normalized);
      });

      const allBookings = Array.from(merged.values()).reverse();

      setBookings(allBookings);
      setSelectedId((current) => {
        if (
          current != null &&
          allBookings.some((b) => String(b.bookingId) === String(current))
        ) {
          return current;
        }

        return allBookings[0]?.bookingId ?? null;
      });
    } catch (error) {
      console.error("Invoice API error:", error);

      const local = localBookings
        .map((booking, index) => normalizeBooking(booking, index))
        .reverse();

      setBookings(local);
      setSelectedId((current) => {
        if (
          current != null &&
          local.some((b) => String(b.bookingId) === String(current))
        ) {
          return current;
        }

        return local[0]?.bookingId ?? null;
      });

      setApiWarning(
        "Could not load database bookings. Showing locally saved bookings only. Check your backend endpoint, CORS settings, and permissions."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  const filteredBookings = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return bookings;

    return bookings.filter((b) =>
      [
        b.bookingId,
        b.customerName,
        b.mobile,
        b.email,
        b.pickup,
        b.drop,
        b.status,
        b.paymentStatus,
      ].some((value) =>
        String(value ?? "").toLowerCase().includes(query)
      )
    );
  }, [bookings, search]);

  const selectedBooking =
    filteredBookings.find(
      (b) => String(b.bookingId) === String(selectedId)
    ) ?? filteredBookings[0] ?? null;

  const downloadPDF = async (booking) => {
    setPdfLoading(String(booking.bookingId));

    let invoiceElement;

    try {
      invoiceElement = document.createElement("div");

      invoiceElement.style.cssText = [
        "position:fixed",
        "left:-10000px",
        "top:0",
        "width:720px",
        "padding:36px",
        "background:#ffffff",
        "color:#222222",
        "font-family:Arial,sans-serif",
        "box-sizing:border-box",
      ].join(";");

      const rows = invoiceRows(booking);

      invoiceElement.innerHTML = `
        <div style="text-align:center;border-bottom:2px solid #d4a017;padding-bottom:18px;margin-bottom:22px">
          <img src="/logo.png" alt="YRD TAXI"
            style="max-width:160px;max-height:85px;object-fit:contain" />
          <h1 style="margin:12px 0 4px;color:#172554">YRD TAXI</h1>
          <p style="margin:0">VALGA VALAMUDAN - TRUSTED RIDES</p>
          <h2 style="margin-top:18px">INVOICE</h2>
          <p>Invoice No: ${escapeHtml(booking.bookingId)}</p>
          <p style="font-weight:bold">${escapeHtml(booking.paymentStatus)}</p>
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:15px">
          <tbody>
            ${rows
              .map(
                ([label, value]) => `
                  <tr>
                    <td style="border:1px solid #ddd;padding:10px;font-weight:bold;width:38%">
                      ${escapeHtml(label)}
                    </td>
                    <td style="border:1px solid #ddd;padding:10px">
                      ${escapeHtml(value)}
                    </td>
                  </tr>
                `
              )
              .join("")}
          </tbody>
        </table>
        <p style="text-align:center;margin-top:26px;color:#555">
          Thank you for choosing YRD TAXI!
        </p>
      `;

      document.body.appendChild(invoiceElement);

      const logo = invoiceElement.querySelector("img");

      if (logo && !logo.complete) {
        await new Promise((resolve) => {
          logo.onload = resolve;
          logo.onerror = resolve;
        });
      }

      const canvas = await html2canvas(invoiceElement, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
      });

      const pdf = new jsPDF("p", "mm", "a4");
      const margin = 10;
      const pageWidth = pdf.internal.pageSize.getWidth() - margin * 2;
      const pageHeight = pdf.internal.pageSize.getHeight() - margin * 2;
      const imageHeight = (canvas.height * pageWidth) / canvas.width;
      const imageData = canvas.toDataURL("image/jpeg", 0.95);

      let remainingHeight = imageHeight;
      let position = 0;

      pdf.addImage(
        imageData,
        "JPEG",
        margin,
        margin,
        pageWidth,
        imageHeight
      );

      remainingHeight -= pageHeight;

      while (remainingHeight > 0) {
        position -= pageHeight;
        pdf.addPage();

        pdf.addImage(
          imageData,
          "JPEG",
          margin,
          margin + position,
          pageWidth,
          imageHeight
        );

        remainingHeight -= pageHeight;
      }

      pdf.save(`YRD-TAXI-Invoice-${booking.bookingId}.pdf`);
    } catch (error) {
      console.error("PDF generation error:", error);
      window.alert(
        "Unable to generate invoice PDF. Check the browser console and logo file."
      );
    } finally {
      invoiceElement?.remove();
      setPdfLoading(null);
    }
  };

  const printInvoice = () => {
    if (!selectedBooking) return;

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      window.alert("Please allow pop-ups to print the invoice.");
      return;
    }

    const rows = invoiceRows(selectedBooking);

    printWindow.document.write(`
      <!doctype html>
      <html>
      <head>
        <title>YRD TAXI Invoice ${escapeHtml(selectedBooking.bookingId)}</title>
        <meta charset="utf-8" />
        <style>
          body { font-family: Arial, sans-serif; padding: 30px; color: #222; }
          header { text-align: center; border-bottom: 2px solid #d4a017; padding-bottom: 16px; }
          header img { max-width: 150px; max-height: 75px; object-fit: contain; }
          table { width: 100%; border-collapse: collapse; margin-top: 24px; }
          td { border: 1px solid #ddd; padding: 10px; overflow-wrap: anywhere; }
          td:first-child { font-weight: bold; width: 38%; }
          @media print { body { padding: 0; } }
        </style>
      </head>
      <body>
        <header>
          <img src="/logo.png" alt="YRD TAXI Logo" />
          <h1>YRD TAXI</h1>
          <p>VALGA VALAMUDAN - TRUSTED RIDES</p>
          <h2>INVOICE</h2>
          <p>Invoice No: ${escapeHtml(selectedBooking.bookingId)}</p>
        </header>
        <table>
          <tbody>
            ${rows
              .map(
                ([label, value]) => `
                  <tr>
                    <td>${escapeHtml(label)}</td>
                    <td>${escapeHtml(value)}</td>
                  </tr>
                `
              )
              .join("")}
          </tbody>
        </table>
        <p style="text-align:center;margin-top:25px">
          Thank you for choosing YRD TAXI!
        </p>
        <script>
          window.onload = function() {
            window.focus();
            window.print();
          };
        </script>
      </body>
      </html>
    `);

    printWindow.document.close();
  };

  return (
    <div className="invoice-wrapper">
      <h2>YRD TAXI - {getRole() === "ADMIN" ? "All Invoices" : "My Invoices"}</h2>
      <p>VALGA VALAMUDAN · TRUSTED RIDES</p>

      <div className="invoice-toolbar">
        <input
          type="search"
          placeholder="Search booking ID, customer, mobile or route"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Search invoices"
        />

        <button onClick={loadInvoices} disabled={loading}>
          {loading ? "Loading..." : "Refresh Invoices"}
        </button>
      </div>

      {apiWarning && <p className="invoice-warning">{apiWarning}</p>}

      {loading && <p>Loading invoices...</p>}

      {!loading && (
        <p>
          Showing {filteredBookings.length} of {bookings.length} invoices
        </p>
      )}

      {!loading && filteredBookings.length === 0 && (
        <p>No invoices found. Complete a booking or check the backend API.</p>
      )}

      {filteredBookings.length > 0 && (
        <div className="invoice-layout">
          <div className="invoice-list">
            {filteredBookings.map((booking, index) => (
              <div
                className="invoice-list-item"
                key={`${booking.bookingId}-${index}`}
              >
                <div>
                  <strong>Invoice #{booking.bookingId}</strong>
                  <p>{booking.customerName}</p>
                  <p>
                    {booking.pickup} → {booking.drop}
                  </p>
                  <strong>{money(booking.fare)}</strong>
                  <p>Payment: {booking.paymentStatus}</p>
                </div>

                <div className="invoice-actions">
                  <button
                    onClick={() => setSelectedId(booking.bookingId)}
                  >
                    View
                  </button>

                  <button
                    onClick={() => downloadPDF(booking)}
                    disabled={pdfLoading !== null}
                  >
                    {pdfLoading === String(booking.bookingId)
                      ? "Generating..."
                      : "PDF"}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {selectedBooking && (
            <div className="invoice-preview">
              <div id="invoice" className="invoice-page">
                <div className="invoice-logo">
                  <img src="/logo.png" alt="YRD TAXI Logo" />
                  <h2>YRD TAXI</h2>
                  <p>VALGA VALAMUDAN · TRUSTED RIDES</p>
                </div>

                <h2>INVOICE #{selectedBooking.bookingId}</h2>

                <p>
                  <b>Customer Name:</b>
                  <span>{selectedBooking.customerName}</span>
                </p>
                <p>
                  <b>Mobile:</b>
                  <span>{selectedBooking.mobile}</span>
                </p>
                <p>
                  <b>Email:</b>
                  <span>{selectedBooking.email}</span>
                </p>
                <p>
                  <b>Pickup:</b>
                  <span>{selectedBooking.pickup}</span>
                </p>
                <p>
                  <b>Drop:</b>
                  <span>{selectedBooking.drop}</span>
                </p>
                <p>
                  <b>Trip Type:</b>
                  <span>{selectedBooking.tripType}</span>
                </p>
                <p>
                  <b>Cab Type:</b>
                  <span>{selectedBooking.carType}</span>
                </p>
                <p>
                  <b>Distance:</b>
                  <span>{selectedBooking.distance} KM</span>
                </p>
                <p>
                  <b>Driver:</b>
                  <span>{selectedBooking.driver}</span>
                </p>
                <p>
                  <b>Driver Phone:</b>
                  <span>{selectedBooking.driverPhone}</span>
                </p>
                <p>
                  <b>Cab Number:</b>
                  <span>{selectedBooking.cabNumber}</span>
                </p>
                <p>
                  <b>Booking Date:</b>
                  <span>{selectedBooking.bookingDate}</span>
                </p>
                <p>
                  <b>Booking Status:</b>
                  <span>{selectedBooking.status}</span>
                </p>
                <p>
                  <b>Payment Method:</b>
                  <span>{selectedBooking.paymentMethod}</span>
                </p>
                <p>
                  <b>Payment Status:</b>
                  <span>{selectedBooking.paymentStatus}</span>
                </p>

                <hr />

                <p>
                  <b>Base Fare:</b>
                  <span>{money(selectedBooking.baseFare)}</span>
                </p>
                <p>
                  <b>Driver Bata:</b>
                  <span>{money(selectedBooking.driverBata)}</span>
                </p>
                <p>
                  <b>Toll Fees:</b>
                  <span>{money(selectedBooking.tollFees)}</span>
                </p>

                <h3>Total Fare: {money(selectedBooking.fare)}</h3>

                <p>Thank you for choosing YRD TAXI!</p>
              </div>

              <div className="invoice-actions">
                <button
                  onClick={() => downloadPDF(selectedBooking)}
                  disabled={pdfLoading !== null}
                >
                  {pdfLoading === String(selectedBooking.bookingId)
                    ? "Generating PDF..."
                    : "Download Selected PDF"}
                </button>

                <button onClick={printInvoice}>Print Invoice</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default InvoicePage;