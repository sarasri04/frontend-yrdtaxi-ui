export const pricePerKm = {

SWIFT:15,
DIZRE:17,
SUV:20,
ERTIGA:22

}

export function calculateFare(distance,car){

return Math.round (distance * pricePerKm[car]);

}