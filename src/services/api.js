import axios from "axios";
import { API_BASE, getErrorMessage } from "./auth";

// Small wrapper around axios for our API: returns response data, or throws an
// Error whose message is readable (backend {message}, plain text, or fallback).
// The auth interceptor (auth.js) adds the Bearer token.

export const apiUrl = (path) => `${API_BASE}/api${path}`;

const run = async (request, fallback) => {
  try {
    const res = await request();
    return res.data;
  } catch (error) {
    throw new Error(getErrorMessage(error, fallback || "Something went wrong. Please try again."));
  }
};

export const apiGet = (path, fallback, params) =>
  run(() => axios.get(apiUrl(path), { params }), fallback);

export const apiPost = (path, body, fallback) =>
  run(() => axios.post(apiUrl(path), body), fallback);

export const apiPut = (path, body, fallback, params) =>
  run(() => axios.put(apiUrl(path), body ?? null, { params }), fallback);

export const apiDelete = (path, fallback) =>
  run(() => axios.delete(apiUrl(path)), fallback);

// Downloads the invoice PDF with the login token (window.open can't send it).
export const downloadInvoicePdf = async (bookingId) => {
  try {
    const res = await axios.get(apiUrl(`/bookings/${bookingId}/invoice/pdf`), {
      responseType: "blob",
    });
    const url = URL.createObjectURL(res.data);
    const link = document.createElement("a");
    link.href = url;
    link.download = `YRD-TAXI-invoice-${bookingId}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (error) {
    const status = error?.response?.status;
    if (status === 401) throw new Error("Please log in to download the invoice.");
    if (status === 403) {
      throw new Error(
        "You can download invoices only for bookings made with your account email."
      );
    }
    throw new Error(getErrorMessage(error, "Could not download the invoice."));
  }
};
