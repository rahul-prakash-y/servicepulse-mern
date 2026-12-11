import mongoose from 'mongoose';

const incidentUpdateSchema = new mongoose.Schema(
  {
    message: String,
    statusSnapshot: String,
    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

const incidentSchema = new mongoose.Schema(
  {
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
      index: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    severity: {
      type: String,
      enum: ['SEV-1', 'SEV-2', 'SEV-3'],
      required: true
    },
    status: {
      type: String,
      enum: ['Open', 'Investigating', 'Resolved'],
      default: 'Open'
    },
    updates: {
      type: [incidentUpdateSchema],
      default: []
    },
    rootCauseSummary: {
      type: String,
      default: ''
    },
    resolvedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

export default mongoose.model('Incident', incidentSchema);
