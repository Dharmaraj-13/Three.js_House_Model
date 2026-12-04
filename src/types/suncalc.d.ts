declare module 'suncalc' {
  export interface GetSunPositionResult {
    altitude: number;
    azimuth: number;
  }
  export function getPosition(date: Date, latitude: number, longitude: number): GetSunPositionResult;
}
