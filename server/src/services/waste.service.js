import mongoose from 'mongoose';
import { DateTime } from 'luxon';
import { env } from '../config/env.js';
import WasteLog from '../models/WasteLog.js';
import { paginationDetails, parsePagination } from '../utils/pagination.js';

export async function listWaste(userId, query) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 20, maxLimit: 100 });
  const filter = { user: userId };
  const [logs, total] = await Promise.all([
    WasteLog.find(filter).sort({ loggedAt: -1 }).skip(skip).limit(limit).lean(),
    WasteLog.countDocuments(filter),
  ]);
  return {
    data: logs.map((log) => ({
      id: String(log._id),
      ingredient: {
        id: String(log.ingredient),
        name: log.ingredientName,
        category: log.category,
        baseUnit: log.baseUnit,
      },
      ingredientName: log.ingredientName,
      category: log.category,
      quantity: log.quantity,
      baseUnit: log.baseUnit,
      reason: log.reason,
      loggedAt: log.loggedAt,
    })),
    pagination: paginationDetails(page, limit, total),
  };
}

export async function getWasteSummary(userId, months) {
  const now = DateTime.now().setZone(env.APP_TIMEZONE);
  const firstMonth = now.startOf('month').minus({ months: months - 1 });
  const start = firstMonth.toUTC().toJSDate();
  const end = now.toUTC().toJSDate();
  const [summary = { totalDiscarded: 0, byCategory: [], byReason: [], byMonth: [] }] = await WasteLog.aggregate([
    {
      $match: {
        user: new mongoose.Types.ObjectId(userId),
        loggedAt: { $gte: start, $lt: end },
      },
    },
    {
      $facet: {
        total: [{ $count: 'count' }],
        byCategory: [
          { $group: { _id: '$category', count: { $sum: 1 } } },
          { $sort: { count: -1, _id: 1 } },
          { $project: { _id: 0, category: '$_id', count: 1 } },
        ],
        byReason: [
          { $group: { _id: '$reason', count: { $sum: 1 } } },
          { $sort: { count: -1, _id: 1 } },
          { $project: { _id: 0, reason: '$_id', count: 1 } },
        ],
        byMonth: [
          {
            $group: {
              _id: {
                $dateToString: {
                  format: '%Y-%m',
                  date: '$loggedAt',
                  timezone: env.APP_TIMEZONE,
                },
              },
              count: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
          { $project: { _id: 0, month: '$_id', count: 1 } },
        ],
      },
    },
    {
      $project: {
        totalDiscarded: { $ifNull: [{ $arrayElemAt: ['$total.count', 0] }, 0] },
        byCategory: 1,
        byReason: 1,
        byMonth: 1,
      },
    },
  ]);

  const monthCounts = new Map(summary.byMonth.map(({ month, count }) => [month, count]));
  const byMonth = Array.from({ length: months }, (_, index) => {
    const month = firstMonth.plus({ months: index }).toFormat('yyyy-MM');
    return { month, count: monthCounts.get(month) ?? 0 };
  });

  return {
    totalDiscarded: summary.totalDiscarded,
    byCategory: summary.byCategory,
    byReason: summary.byReason,
    byMonth,
  };
}
