require('dotenv').config();
const mongoose = require('mongoose');
const Admin = require('../models/admin.model');
const { generateAdminToken } = require('./admin-jwt');

const createHonleyAdmin = async () => {
    try {
        console.log('Connecting to MongoDB...');
        
        const MONGO_URI = process.env.MONGO_URI;
        if (!MONGO_URI) {
            throw new Error('MONGO_URI environment variable is required');
        }

        await mongoose.connect(MONGO_URI);
        console.log('✅ Connected to MongoDB successfully');

        const adminData = {
            email: 'honley@moniq.sh',
            password: 'MoniqSH2025!@#',
            name: 'Honley'
        };

        console.log('Creating Honley admin...');

        const existingAdmin = await Admin.findOne({ email: adminData.email });
        
        if (existingAdmin) {
            console.log(`⚠️  Admin ${adminData.email} already exists`);
            
            const token = generateAdminToken(existingAdmin._id);
            
            console.log('\n🎉 Honley admin found!');
            console.log('📋 Admin details:');
            console.log(`   • Name: ${existingAdmin.name}`);
            console.log(`   • Email: ${existingAdmin.email}`);
            console.log(`   • Status: ${existingAdmin.isActive ? 'Active' : 'Inactive'}`);
            console.log(`   • Last Login: ${existingAdmin.lastLogin}`);
            
            console.log('\n🔑 JWT Token for CLI:');
            console.log(token);
            
        } else {
            const admin = new Admin({
                email: adminData.email,
                password: adminData.password,
                name: adminData.name,
                isActive: true,
                lastLogin: new Date()
            });

            await admin.save();
            console.log(`✅ Admin ${adminData.email} created successfully`);

            const token = generateAdminToken(admin._id);
            
            console.log('\n🎉 Honley admin created!');
            console.log('📋 Admin details:');
            console.log(`   • Name: ${admin.name}`);
            console.log(`   • Email: ${admin.email}`);
            console.log(`   • Status: ${admin.isActive ? 'Active' : 'Inactive'}`);
            console.log(`   • Created: ${admin.createdAt}`);
            
            console.log('\n🔑 JWT Token for CLI:');
            console.log(token);
        }

        await mongoose.connection.close();
        console.log('\n✅ MongoDB connection closed');

    } catch (error) {
        console.error('❌ Fatal error:', error.message);
        process.exit(1);
    }
};

createHonleyAdmin(); 