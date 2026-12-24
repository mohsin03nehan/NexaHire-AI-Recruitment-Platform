// Shape returned to clients. Never includes passwordHash or internal fields.
function publicUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive !== false,
    createdAt: user.createdAt || null,
  };
}
module.exports = publicUser;
