const Student = require('../models/Student');
const {
  createHttpError,
  assertValidObjectId,
  escapeRegex,
} = require('../utils/httpError');

const ALLOWED_SORT_FIELDS = new Set(['name', 'rollNumber', 'course', 'marks', 'createdAt']);

// GET /api/students
async function getStudents(req, res, next) {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const sortBy = ALLOWED_SORT_FIELDS.has(req.query.sortBy) ? req.query.sortBy : 'createdAt';
    const order = req.query.order === 'asc' ? 1 : -1;
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = 10;
    const skip = (page - 1) * limit;

    const filter = {};
    if (search) {
      const regex = { $regex: escapeRegex(search), $options: 'i' };
      filter.$or = [{ name: regex }, { rollNumber: regex }, { course: regex }];
    }

    const [students, total] = await Promise.all([
      Student.find(filter)
        .sort({ [sortBy]: order, _id: 1 })
        .skip(skip)
        .limit(limit),
      Student.countDocuments(filter),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limit));

    res.json({
      students,
      total,
      page,
      limit,
      totalPages,
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/students (Admin only)
async function createStudent(req, res, next) {
  try {
    const { name, rollNumber, course, marks } = req.body || {};

    if (typeof rollNumber !== 'string' || !rollNumber.trim()) {
      throw createHttpError(400, 'Roll number is required');
    }

    const normalizedRoll = rollNumber.trim().toUpperCase();
    const existing = await Student.findOne({ rollNumber: normalizedRoll });
    if (existing) {
      throw createHttpError(409, `Roll number ${normalizedRoll} already exists`);
    }

    const student = await Student.create({
      name,
      rollNumber: normalizedRoll,
      course,
      marks: Number(marks),
      createdBy: req.user._id,
    });

    res.status(201).json(student);
  } catch (err) {
    next(err);
  }
}

// PUT /api/students/:id (Admin only)
async function updateStudent(req, res, next) {
  try {
    const { id } = req.params;
    assertValidObjectId(id, 'student ID');

    const { name, rollNumber, course, marks } = req.body || {};
    if (typeof rollNumber !== 'string' || !rollNumber.trim()) {
      throw createHttpError(400, 'Roll number is required');
    }

    const normalizedRoll = rollNumber.trim().toUpperCase();
    const duplicate = await Student.findOne({
      rollNumber: normalizedRoll,
      _id: { $ne: id },
    });
    if (duplicate) {
      throw createHttpError(409, `Roll number ${normalizedRoll} already exists`);
    }

    const updated = await Student.findByIdAndUpdate(
      id,
      {
        name,
        rollNumber: normalizedRoll,
        course,
        marks: Number(marks),
      },
      { returnDocument: 'after', runValidators: true }
    );

    if (!updated) {
      throw createHttpError(404, 'Student record not found');
    }

    res.json(updated);
  } catch (err) {
    next(err);
  }
}

// DELETE /api/students/:id (Admin only)
async function deleteStudent(req, res, next) {
  try {
    const { id } = req.params;
    assertValidObjectId(id, 'student ID');

    const deleted = await Student.findByIdAndDelete(id);
    if (!deleted) {
      throw createHttpError(404, 'Student record not found');
    }

    res.json({ message: 'Student deleted', id: deleted._id });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getStudents,
  createStudent,
  updateStudent,
  deleteStudent,
};
