const JobApplication = require('../models/JobApplication');
const { JOB_STATUSES } = require('../models/JobApplication');
const { createHttpError, assertValidObjectId } = require('../utils/httpError');

async function getUserJobSummary(userId) {
  const countsByStatus = await JobApplication.aggregate([
    { $match: { user: userId } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const summary = {
    total: 0,
    Applied: 0,
    Interview: 0,
    Selected: 0,
    Rejected: 0,
  };

  for (const row of countsByStatus) {
    if (Object.hasOwn(summary, row._id)) {
      summary[row._id] = row.count;
      summary.total += row.count;
    }
  }

  return summary;
}

// GET /api/jobs
async function getJobs(req, res, next) {
  try {
    const filter = { user: req.user._id };
    if (req.query.status !== undefined && req.query.status !== '' && req.query.status !== 'All') {
      if (!JOB_STATUSES.includes(req.query.status)) {
        throw createHttpError(
          400,
          'Invalid status filter. Allowed values: Applied, Interview, Selected, Rejected'
        );
      }
      filter.status = req.query.status;
    }

    const [applications, summary] = await Promise.all([
      JobApplication.find(filter).sort({ applicationDate: -1, createdAt: -1 }),
      getUserJobSummary(req.user._id),
    ]);

    res.json({ applications, summary });
  } catch (err) {
    next(err);
  }
}

// POST /api/jobs
async function createJob(req, res, next) {
  try {
    const { companyName, jobRole, applicationDate, status = 'Applied', notes = '' } = req.body || {};

    if (!JOB_STATUSES.includes(status)) {
      throw createHttpError(
        400,
        'Invalid status value. Allowed values: Applied, Interview, Selected, Rejected'
      );
    }

    const parsedDate = new Date(applicationDate);
    if (!applicationDate || Number.isNaN(parsedDate.getTime())) {
      throw createHttpError(400, 'Please enter a valid application date');
    }

    const application = await JobApplication.create({
      user: req.user._id,
      companyName,
      jobRole,
      applicationDate: parsedDate,
      status,
      notes,
    });

    const summary = await getUserJobSummary(req.user._id);
    res.status(201).json({ application, summary });
  } catch (err) {
    next(err);
  }
}

// PUT /api/jobs/:id
async function updateJob(req, res, next) {
  try {
    const { id } = req.params;
    assertValidObjectId(id, 'job application ID');

    const { companyName, jobRole, applicationDate, status, notes } = req.body || {};

    if (status !== undefined && !JOB_STATUSES.includes(status)) {
      throw createHttpError(
        400,
        'Invalid status value. Allowed values: Applied, Interview, Selected, Rejected'
      );
    }

    const updates = {};
    if (companyName !== undefined) updates.companyName = companyName;
    if (jobRole !== undefined) updates.jobRole = jobRole;
    if (status !== undefined) updates.status = status;
    if (notes !== undefined) updates.notes = notes;
    if (applicationDate !== undefined) {
      const parsedDate = new Date(applicationDate);
      if (Number.isNaN(parsedDate.getTime())) {
        throw createHttpError(400, 'Please enter a valid application date');
      }
      updates.applicationDate = parsedDate;
    }

    const updated = await JobApplication.findOneAndUpdate(
      { _id: id, user: req.user._id },
      updates,
      { returnDocument: 'after', runValidators: true }
    );

    if (!updated) {
      throw createHttpError(404, 'Job application not found');
    }

    const summary = await getUserJobSummary(req.user._id);
    res.json({ application: updated, summary });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/jobs/:id
async function deleteJob(req, res, next) {
  try {
    const { id } = req.params;
    assertValidObjectId(id, 'job application ID');

    const deleted = await JobApplication.findOneAndDelete({
      _id: id,
      user: req.user._id,
    });

    if (!deleted) {
      throw createHttpError(404, 'Job application not found');
    }

    const summary = await getUserJobSummary(req.user._id);
    res.json({ message: 'Job application deleted', id: deleted._id, summary });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getJobs,
  createJob,
  updateJob,
  deleteJob,
};
