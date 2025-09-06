const yup = require('yup');
const Versions = require('../models/versions.model');
const versionSchema = require('../schemas/versions.schema');

const createVersion = async (req, res) => {
    try {
        const validatedData = await versionSchema.validate(req.body);
        
        const existingVersion = await Versions.findOne({ version: validatedData.version });
        if (existingVersion) {
            return res.status(400).json({
                success: false,
                data: {
                    message: 'Version already exists'
                }
            });
        }
        
        await Versions.updateMany({}, { is_active: false });
        
        const newVersion = new Versions({
            version: validatedData.version,
            changelog: validatedData.changelog,
            release_date: new Date(),
            is_active: true
        });
        
        await newVersion.save();
        
        res.status(201).json({
            success: true,
            data: {
                message: `Version ${validatedData.version} created successfully`,
                version: newVersion.version,
                changelog: newVersion.changelog,
                release_date: newVersion.release_date
            }
        });
    } catch (error) {
        if (error instanceof yup.ValidationError) {
            return res.status(400).json({
                success: false,
                data: {
                    message: 'Validation failed',
                    error: error.errors[0]
                }
            });
        }
        
        console.error('Error creating version:', error);
        res.status(500).json({
            success: false,
            data: {
                message: 'Internal server error'
            }
        });
    }
};

const checkUpdates = async (req, res) => {
    try {
        const latestVersion = await Versions.findOne({ is_active: true });
        
        if (!latestVersion) {
            return res.status(200).json({
                latest_version: null,
                changelog: null
            });
        }
        
        res.status(200).json({
            latest_version: latestVersion.version,
            changelog: latestVersion.changelog
        });
    } catch (error) {
        console.error('Error checking updates:', error);
        res.status(500).json({
            success: false,
            data: {
                message: 'Internal server error'
            }
        });
    }
};

const getAllVersions = async (req, res) => {
    try {
        const versions = await Versions.find()
            .sort({ release_date: -1 })
            .limit(20);
        
        res.status(200).json({
            success: true,
            data: {
                versions,
                total: versions.length
            }
        });
    } catch (error) {
        console.error('Error fetching versions:', error);
        res.status(500).json({
            success: false,
            data: {
                message: 'Internal server error'
            }
        });
    }
};

module.exports = {
    createVersion,
    checkUpdates,
    getAllVersions
}; 