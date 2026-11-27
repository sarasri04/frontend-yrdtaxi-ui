// 🚖 YRD TAXI - Distance & Fare Calculator

export const BASE_KM = 110;

// Rates per KM
export const pricePerKm = {
  ONEWAY: {
    SWIFT: 15,
    DIZRE: 17,
    SUV: 20,
    ERTIGA: 22,
  },

  ROUND: {
    SWIFT: 14,
    DIZRE: 16,
    SUV: 19,
    RETIGA: 21,
  },
};

// Driver Bata for long round trips
export const ROUND_DRIVER_BATA = 300;

// Short round-trip additional charge
export const SHORT_ROUND_CHARGE = 600;


// =====================================================
// GOOGLE ROUTE DISTANCE
// =====================================================

export function calculateRouteDistance(directions) {
  try {
    if (
      !directions ||
      !directions.routes ||
      directions.routes.length === 0 ||
      !directions.routes[0].legs
    ) {
      return 0;
    }

    let totalMeters = 0;

    directions.routes[0].legs.forEach((leg) => {
      if (leg.distance && leg.distance.value) {
        totalMeters += leg.distance.value;
      }
    });

    return Math.ceil(totalMeters / 1000);
  } catch (error) {
    console.error("Route distance error:", error);
    return 0;
  }
}


// =====================================================
// FARE CALCULATOR
// =====================================================

export function calculateFare(
  oneWayDistanceKm,
  tripType,
  carType,
  tollFees = 0
) {
  const normalizedTripType = String(tripType || "ONEWAY").toUpperCase();
  const normalizedCarType = String(carType || "SEDAN").toUpperCase();

  const ratePerKm =
    pricePerKm?.[normalizedTripType]?.[normalizedCarType] || 0;

  const oneWayKm = Math.ceil(Number(oneWayDistanceKm) || 0);

  if (!oneWayKm || !ratePerKm) {
    return {
      oneWayKm: 0,
      actualKm: 0,
      baseKm: BASE_KM,
      extraKm: 0,
      billingKm: 0,
      ratePerKm: 0,
      baseFare: 0,
      extraFare: 0,
      cabFare: 0,
      driverBata: 0,
      tollFees: 0,
      totalFare: 0,
    };
  }

  // ===================================================
  // ROUND TRIP DISTANCE
  // ===================================================

  const actualKm =
    normalizedTripType === "ROUND"
      ? oneWayKm * 2
      : oneWayKm;


  // ===================================================
  // CAB FARE
  // ===================================================

  let baseFare = 0;
  let extraFare = 0;
  let cabFare = 0;
  let extraKm = 0;
  let billingKm = 0;

  if (normalizedTripType === "ROUND" && oneWayKm < BASE_KM) {

    // Short round trip:
    // One-way fare + ₹600

    const oneWayRate =
      pricePerKm?.ONEWAY?.[normalizedCarType] || 0;

    const oneWayBaseFare =
      Math.min(oneWayKm, BASE_KM) * oneWayRate;

    const oneWayExtraKm =
      oneWayKm > BASE_KM
        ? oneWayKm - BASE_KM
        : 0;

    const oneWayExtraFare =
      oneWayExtraKm * oneWayRate;

    const oneWayFare =
      oneWayBaseFare + oneWayExtraFare;

    cabFare = oneWayFare + SHORT_ROUND_CHARGE;

    baseFare = oneWayBaseFare;
    extraFare = oneWayExtraFare;

    billingKm = oneWayKm;

  } else {

    // Normal one-way / long round trip

    const billableKm = Math.max(actualKm, BASE_KM);

    extraKm =
      actualKm > BASE_KM
        ? actualKm - BASE_KM
        : 0;

    baseFare = BASE_KM * ratePerKm;

    extraFare = extraKm * ratePerKm;

    cabFare = baseFare + extraFare;

    billingKm = billableKm;
  }


  // ===================================================
  // DRIVER BATA
  // ===================================================

  let driverBata = 0;

  if (
    normalizedTripType === "ROUND" &&
    oneWayKm >= BASE_KM
  ) {
    driverBata = ROUND_DRIVER_BATA;
  }


  // ===================================================
  // TOLL
  // ===================================================

  const finalTollFees = Math.max(
    0,
    Number(tollFees) || 0
  );


  // ===================================================
  // FINAL TOTAL
  // ===================================================

  const totalFare =
    cabFare +
    driverBata +
    finalTollFees;


  return {
    // Original one-way Google distance
    oneWayKm,

    // Billing distance
    actualKm,

    baseKm: BASE_KM,

    extraKm,

    billingKm,

    ratePerKm,

    baseFare: Math.round(baseFare),

    extraFare: Math.round(extraFare),

    // Cab fare only
    cabFare: Math.round(cabFare),

    // Additional charges
    driverBata: Math.round(driverBata),

    tollFees: Math.round(finalTollFees),

    // FINAL AMOUNT
    totalFare: Math.round(totalFare),
  };
}