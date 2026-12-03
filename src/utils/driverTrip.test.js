import { driverShare, isActiveTrip, statusLabel, whatsappNumber } from "./driverTrip";

describe("driverTrip helpers", () => {
  test("driver earning is fare without tolls", () => {
    expect(driverShare({ totalFare: 2000, tollFees: 200 })).toBe(1800);
    expect(driverShare({ totalFare: 1500 })).toBe(1500);
    expect(driverShare({ totalFare: 100, tollFees: 300 })).toBe(0);
  });

  test("active trips are the ones the driver still has to run", () => {
    ["DRIVER_ASSIGNED", "ACCEPTED", "DRIVER_REACHED", "STARTED"].forEach((status) =>
      expect(isActiveTrip({ status })).toBe(true)
    );
    ["COMPLETED", "PAID", "CANCELLED", "REQUESTED"].forEach((status) =>
      expect(isActiveTrip({ status })).toBe(false)
    );
  });

  test("whatsapp number always has a single 91 prefix", () => {
    expect(whatsappNumber("9876543210")).toBe("919876543210");
    expect(whatsappNumber("+91 98765 43210")).toBe("919876543210");
    expect(whatsappNumber("919876543210")).toBe("919876543210");
    expect(whatsappNumber("09876543210")).toBe("919876543210");
    expect(whatsappNumber("")).toBe("");
    expect(whatsappNumber("12345")).toBe("");
  });

  test("unknown status falls back to the raw value", () => {
    expect(statusLabel("DRIVER_REACHED")).toBe("At pickup — enter OTP");
    expect(statusLabel("SOMETHING")).toBe("SOMETHING");
  });
});
