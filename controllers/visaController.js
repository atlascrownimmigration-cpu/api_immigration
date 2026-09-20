import Visa from '../models/Visa.js';
import mongoose from 'mongoose';
import { cloudinary } from '../config/cloudinary.js';

// Whitelist of allowed fields to prevent mass assignment
const ALLOWED_VISA_FIELDS = [
  'userId', 'familyName', 'givenNames', 'documentNumber',
  'visaClassSubclass', 'visaApplicant', 'visaGrantDate',
  'visaExpiryDate', 'location', 'visaStatus', 'visaGrantNumber',
  'entriesAllowed', 'mustNotArriveAfter', 'enterBeforeDate',
  'periodOfStay', 'visaType', 'dateOfBirth', 'nationality',
  'applicationType', 'status', 'fullName', 'employer', 'jobTitle', 'type', 'trn', 'visaorigin',
  'documentUrl', 'document', 'biometricsNumber', 'dateOfBiometricsEnrolment',
  'biometricsExpiryDate', 'uci', 'applicationNumber', 'receiveDate',
  'medicalExaminationPassDate', 'documentReviewDate', 'latestUpdate', 'documents'
];

// Helper to pick only allowed fields from request body
const sanitizeBody = (body) => {
  const sanitized = {};
  for (const key of ALLOWED_VISA_FIELDS) {
    if (body[key] !== undefined) {
      sanitized[key] = body[key];
    }
  }
  if (body.document !== undefined && !sanitized.documentUrl) {
    sanitized.documentUrl = body.document;
  }
  return sanitized;
};

// Helper to validate MongoDB ObjectId
const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

// Helper to get origin
const getOrigin = (req) => req.query?.origin || req.body?.origin;

export const createVisa = async (req, res) => {
  try {
    const origin = getOrigin(req);
    if (!origin) return res.status(400).json({ message: 'Origin is required' });

    const sanitizedData = sanitizeBody(req.body);
    sanitizedData.visaorigin = origin; // Force the origin
    sanitizedData.document = [];

    if (req.body.document && Array.isArray(req.body.document)) {
      for (const doc of req.body.document) {
        if (doc.url) {
          sanitizedData.document.push({
            name: doc.name || doc.documentName,
            url: doc.url
          });
        } else if (doc.document && typeof doc.document === 'string' && doc.document.startsWith('data:')) {
          if (!doc.documentName) {
            return res.status(400).json({ message: 'Document name is required for all uploaded files' });
          }
          const uploadResponse = await cloudinary.uploader.upload(doc.document, {
            folder: 'immigration_documents'
          });
          sanitizedData.document.push({
            name: doc.documentName,
            url: uploadResponse.secure_url
          });
        }
      }
    } else if (req.body.document && typeof req.body.document === 'string' && req.body.document.startsWith('data:')) {
      // Upload base64 document to Cloudinary
      const docName = Array.isArray(req.body.documentName) ? req.body.documentName[0] : req.body.documentName;
      if (!docName) {
        return res.status(400).json({ message: 'Document name is required' });
      };

      const uploadResponse = await cloudinary.uploader.upload(req.body.document, {
        folder: 'immigration_documents'
      });
      
      sanitizedData.document.push(
        {
          name: docName,
          url: uploadResponse.secure_url
        }
      )
    } else if (req.file && req.file.path) {
      const documentName = Array.isArray(req.body.documentName) ? req.body.documentName[0] : req.body.documentName;

      if(!documentName){
        return res.status(400).json({ message: 'Document name is required' });
      };

      // Document was uploaded via multipart/form-data middleware
      sanitizedData.document.push(
        {
          name: documentName,
          url: req.file.path
        }
      )
    };

    delete sanitizedData.documentUrl;

    const newVisa = new Visa(sanitizedData);
    await newVisa.save();
    res.status(201).json({ message: 'Visa created successfully', visa: newVisa });
  } catch (error) {
    console.error('Create visa error:', error);
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Visa grant number already exists' });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: 'Server error while creating visa' });
  }
};

export const updateVisa = async (req, res) => {
  try {

    const origin = getOrigin(req);
    if (!origin) return res.status(400).json({ message: 'Origin is required' });

    if (!req.body) {
      return res.status(400).json({ message: 'Enter fields to update' });
    }

    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid visa ID format' });
    }

    const sanitizedData = sanitizeBody(req.body);

    sanitizedData.document = [];

    // Prevent changing visaGrantNumber and visaorigin via update to avoid confusion
    delete sanitizedData.visaGrantNumber;
    delete sanitizedData.visaorigin;

    if (req.body.documents && Array.isArray(req.body.documents)) {
      for (const doc of req.body.documents) {
        if (doc.url) {
          sanitizedData.document.push({
            name: doc.name || doc.documentName,
            url: doc.url
          });
        } else if (doc.document && typeof doc.document === 'string' && doc.document.startsWith('data:')) {
          if (!doc.documentName) {
            return res.status(400).json({ message: 'Document name is required for all uploaded files' });
          }
          const uploadResponse = await cloudinary.uploader.upload(doc.document, {
            folder: 'immigration_documents'
          });
          sanitizedData.document.push({
            name: doc.documentName,
            url: uploadResponse.secure_url
          });
        }
      }
    } else if (req.body.document && typeof req.body.document === 'string' && req.body.document.startsWith('data:')) {
      // Upload base64 document to Cloudinary
      const docName = Array.isArray(req.body.documentName) ? req.body.documentName[0] : req.body.documentName;
      if (!docName) {
        return res.status(400).json({ message: 'Document name is required' });
      };

      const uploadResponse = await cloudinary.uploader.upload(req.body.document, {
        folder: 'immigration_documents'
      });
      
      sanitizedData.document.push(
        {
          name: docName,
          url: uploadResponse.secure_url
        }
      )
    } else if (req.file && req.file.path) {
      const documentName = Array.isArray(req.body.documentName) ? req.body.documentName[0] : req.body.documentName;

      if(!documentName){
        return res.status(400).json({ message: 'Document name is required' });
      };

      // Document was uploaded via multipart/form-data middleware
      sanitizedData.document.push(
        {
          name: documentName,
          url: req.file.path
        }
      )
    };

    const updatedVisa = await Visa.findOneAndUpdate({ _id: id, visaorigin: origin }, sanitizedData, { returnDocument: 'after', runValidators: true });
    
    if (!updatedVisa) {
      return res.status(404).json({ message: 'Visa not found or does not belong to this origin' });
    }
    
    res.status(200).json({ message: 'Visa updated successfully', visa: updatedVisa });
  } catch (error) {
    console.error('Update visa error:', error);
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Visa grant number already exists' });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: 'Server error while updating visa' });
  }
};

export const deleteVisa = async (req, res) => {
  try {
    const origin = getOrigin(req);
    if (!origin) return res.status(400).json({ message: 'Origin is required' });

    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid visa ID format' });
    }

    const deletedVisa = await Visa.findOneAndDelete({ _id: id, visaorigin: origin });
    
    if (!deletedVisa) {
      return res.status(404).json({ message: 'Visa not found or does not belong to this origin' });
    }

    // Helper to delete from Cloudinary
    const deleteFromCloudinary = async (url) => {
      if (!url) return;
      const match = url.match(/immigration_documents\/[^.]+/);
      if (match) {
        const publicId = match[0];
        try {
          await cloudinary.uploader.destroy(publicId);
        } catch (err) {
          console.error('Failed to delete from Cloudinary:', err);
        }
      }
    };

    // Delete legacy documentUrl if exists
    if (deletedVisa.documentUrl) {
      await deleteFromCloudinary(deletedVisa.documentUrl);
    }

    // Delete documents in the array
    if (deletedVisa.document && Array.isArray(deletedVisa.document)) {
      for (const doc of deletedVisa.document) {
        if (doc.url) {
          await deleteFromCloudinary(doc.url);
        }
      }
    }
    
    res.status(200).json({ message: 'Visa deleted successfully' });
  } catch (error) {
    console.error('Delete visa error:', error);
    res.status(500).json({ message: 'Server error while deleting visa' });
  }
};

export const getVisasByUser = async (req, res) => {
  try {
    const origin = getOrigin(req);
    if (!origin) return res.status(400).json({ message: 'Origin is required' });

    const { userId } = req.params;

    if (!isValidObjectId(userId)) {
      return res.status(400).json({ message: 'Invalid user ID format' });
    }
    
    // Only allow users to query their own visas unless they are admin/employe
    if (req.user.role === 'user' && req.user._id.toString() !== userId) {
      return res.status(403).json({ message: 'Forbidden. You can only access your own visas.' });
    }

    const query = { userId, visaorigin: origin };

    if (req.query.applicationType) {
      const appType = req.query.applicationType.toLowerCase();
      const allowedTypes = ['visa', 'sponsorship', 'aewv'];
      if (!allowedTypes.includes(appType)) {
        return res.status(400).json({
          message: `Invalid application type. Supported types are ${allowedTypes.join(', ')}`
        });
      }
      query.applicationType = appType;
    }

    const visas = await Visa.find(query);
    res.status(200).json({ visas });
  } catch (error) {
    console.error('Get visas by user error:', error);
    res.status(500).json({ message: 'Server error while fetching visas' });
  }
};

export const getVisasByApplicationType = async (req, res) => {
  try {
    const origin = getOrigin(req);
    if (!origin) return res.status(400).json({ message: 'Origin is required' });

    const applicationType = (req.params.applicationType || req.query.applicationType)?.toLowerCase();

    const allowedTypes = ['visa', 'sponsorship', 'aewv'];
    if (!applicationType || !allowedTypes.includes(applicationType)) {
      return res.status(400).json({
        message: `Invalid application type. Supported types are ${allowedTypes.join(', ')}`
      });
    }

    let query = {
      visaorigin: origin,
      applicationType
    };

    // If user role, only fetch their own visas
    if (req.user.role === 'user') {
      query.userId = req.user._id;
    } else if (req.query.userId) {
      if (!isValidObjectId(req.query.userId)) {
        return res.status(400).json({ message: 'Invalid user ID format' });
      }
      query.userId = req.query.userId;
    }

    const visas = await Visa.find(query).populate('userId', 'username email origin');
    res.status(200).json({ visas });
  } catch (error) {
    console.error('Get visas by application type error:', error);
    res.status(500).json({ message: 'Server error while fetching visas by application type' });
  }
};

export const getAllVisas = async (req, res) => {
  try {
    const origin = getOrigin(req);
    if (!origin) return res.status(400).json({ message: 'Origin is required' });

    // Only admin and employe can access this
    if (req.user.role === 'user') {
      return res.status(403).json({ message: 'Forbidden.' });
    }

    const query = { visaorigin: origin };

    if (req.query.applicationType) {
      const appType = req.query.applicationType.toLowerCase();
      const allowedTypes = ['visa', 'sponsorship', 'aewv'];
      if (!allowedTypes.includes(appType)) {
        return res.status(400).json({
          message: `Invalid application type. Supported types are ${allowedTypes.join(', ')}`
        });
      }
      query.applicationType = appType;
    }

    const visas = await Visa.find(query).populate('userId', 'username email origin');
    res.status(200).json({ visas });
  } catch (error) {
    console.error('Get all visas error:', error);
    res.status(500).json({ message: 'Server error while fetching all visas' });
  }
};

export const getVisaByGrantNumber = async (req, res) => {
  try {
    const origin = getOrigin(req);
    if (!origin) return res.status(400).json({ message: 'Origin is required' });

    const { grantNumber } = req.params;
    const visa = await Visa.findOne({ visaGrantNumber: grantNumber, visaorigin: origin });
    
    if (!visa) {
      return res.status(404).json({ message: 'Visa not found' });
    }

    // Route is now public, so we don't check req.user
    res.status(200).json(visa);
  } catch (error) {
    console.error('Get visa by grant number error:', error);
    res.status(500).json({ message: 'Server error while fetching visa' });
  }
};

export const searchVisa = async (req, res) => {
  try {
    const origin = getOrigin(req);
    if (!origin) return res.status(400).json({ message: 'Origin is required' });

    const { searchType, referenceNumber } = req.body;
    
    if (!searchType || !referenceNumber) {
      return res.status(400).json({ message: 'Search type and reference number are required' });
    }

    let query = { visaorigin: origin };
    if (searchType === 'passport') {
      query.documentNumber = referenceNumber;
    } else if (searchType === 'visaGrantNumber') {
      query.visaGrantNumber = referenceNumber;
    } else if (searchType === 'trn') {
      query.trn = referenceNumber;
    } else {
      return res.status(400).json({ message: 'Invalid search type. Supported types are passport, visaGrantNumber, and trn' });
    }

    const visa = await Visa.findOne(query);
    
    if (!visa) {
      return res.status(404).json({ message: 'Visa not found' });
    }

    res.status(200).json(visa);
  } catch (error) {
    console.error('Search visa error:', error);
    res.status(500).json({ message: 'Server error while searching visa' });
  }
};
