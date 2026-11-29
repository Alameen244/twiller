import mongoose from 'mongoose';

const AudioUploadGrantSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
});

export default mongoose.model('AudioUploadGrant', AudioUploadGrantSchema);
