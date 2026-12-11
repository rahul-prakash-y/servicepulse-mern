import mongoose from 'mongoose';

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    url: {
      type: String,
      required: true,
      trim: true,
      validate: {
        validator(value) {
          try {
            const parsedUrl = new URL(value);
            return ['http:', 'https:'].includes(parsedUrl.protocol);
          } catch {
            return false;
          }
        },
        message: 'URL must be a valid HTTP or HTTPS URL.'
      }
    },
    environment: {
      type: String,
      enum: ['production', 'staging', 'development'],
      default: 'production'
    },
    owner: {
      type: String,
      required: true,
      trim: true
    },
    latencyThresholdMs: {
      type: Number,
      default: 800,
      min: 50,
      max: 30000
    },
    status: {
      type: String,
      enum: ['Healthy', 'Degraded', 'Down', 'Unknown'],
      default: 'Unknown'
    },
    lastCheckedAt: {
      type: Date,
      default: null
    },
    lastLatencyMs: {
      type: Number,
      default: null
    }
  },
  { timestamps: true }
);

serviceSchema.index({ environment: 1, status: 1 });

export default mongoose.model('Service', serviceSchema);
