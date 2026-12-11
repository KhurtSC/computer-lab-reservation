import { getHolidays } from '../services/holidayService.js';

// If getHolidays throws, Express passes the error to the error middleware.
export async function list(req, res) {
  res.json(await getHolidays(req.query.year));
}
