import mongoose from 'mongoose';

const healthCheckSchema = new mongoose.Schema({
  serviceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Service',
    required: true,
    index: true
  },
  status: {
    type: String,
    enum: ['Healthy', 'Degraded', 'Down'],
    required: true
  },
  statusCode: {
    type: Number,
    default: null
  },
  responseTimeMs: {
    type: Number,
    required: true
  },
  errorMessage: {
    type: String,
    default: null
  },
  checkedAt: {
    type: Date,
    default: Date.now
  }
});

export default mongoose.model('HealthCheck', healthCheckSchema);
