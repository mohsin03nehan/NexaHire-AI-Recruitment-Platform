const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const ApiError = require('../utils/apiError');
const { publicNotification } = require('../utils/serializers');

async function listMyNotifications(req, res, next) {
  try {
    let query = Notification.find({ user: req.user._id });
    if (query && typeof query.sort === 'function') query = query.sort({ createdAt: -1 });
    if (query && typeof query.limit === 'function') query = query.limit(50);
    const notifications = await query;
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    return res.json({
      success: true,
      notifications: notifications.map(publicNotification),
      unreadCount,
    });
  } catch (err) { return next(err); }
}

async function markNotificationRead(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw new ApiError(400, 'Invalid notification id');
    }
    const notification = await Notification.findOne({ _id: req.params.id, user: req.user._id });
    if (!notification) throw new ApiError(404, 'Notification not found');
    notification.isRead = true;
    await notification.save();
    return res.json({ success: true, notification: publicNotification(notification) });
  } catch (err) { return next(err); }
}

module.exports = { listMyNotifications, markNotificationRead };
