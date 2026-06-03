const User = require('../models/User');
const Workspace = require('../models/Workspace');
const Project = require('../models/Project');
const Task = require('../models/Task');

const seedDatabase = async () => {
  try {
    const userCount = await User.countDocuments({});
    if (userCount > 0) {
      console.log('Database already contains records. Skipping seed process.');
      return;
    }

    console.log('Database empty. Bootstrapping mock enterprise records...');

    // 1. Create Users
    const admin = new User({
      name: 'Sarah Jenkins',
      email: 'admin@collabflow.com',
      password: 'change_me_in_production', // Will be hashed by userSchema pre-save hook
      role: 'Super Admin',
      avatar: '',
      verified: true
    });
    // Set password explicitly (will hash)
    admin.password = '123456';
    await admin.save();

    const pm = new User({
      name: 'Marcus Vance',
      email: 'pm@collabflow.com',
      password: 'change_me_in_production',
      role: 'Project Manager',
      avatar: '',
      verified: true
    });
    pm.password = '123456';
    await pm.save();

    const dev = new User({
      name: 'Alex Rivera',
      email: 'dev@collabflow.com',
      password: 'change_me_in_production',
      role: 'Team Member',
      avatar: '',
      verified: true
    });
    dev.password = '123456';
    await dev.save();

    console.log('Users created: admin@collabflow.com, pm@collabflow.com, dev@collabflow.com (all password: "123456")');

    // 2. Create Workspace
    const workspace = await Workspace.create({
      name: 'Global Engineering & Design',
      description: 'Acme Corp core workspace for platform engineering and product design sprints.',
      owner: admin._id,
      members: [
        { user: admin._id, role: 'Super Admin' },
        { user: pm._id, role: 'Project Manager' },
        { user: dev._id, role: 'Team Member' }
      ]
    });

    console.log(`Workspace created: "${workspace.name}"`);

    // 3. Create Projects
    const project1 = await Project.create({
      name: 'CollabFlow SaaS Platform',
      description: 'Core MERN stack dashboard refactor and Gemini AI features integration.',
      priority: 'High',
      status: 'Active',
      startDate: new Date(),
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      workspace: workspace._id,
      manager: pm._id
    });

    const project2 = await Project.create({
      name: 'Mobile App Redesign',
      description: 'Upgrade React Native dashboard and theme integrations.',
      priority: 'Medium',
      status: 'Planning',
      startDate: new Date(),
      endDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000), // 45 days
      workspace: workspace._id,
      manager: admin._id
    });

    console.log(`Projects created: "${project1.name}", "${project2.name}"`);

    // 4. Create Tasks
    await Task.create([
      {
        title: 'Integrate Token Refresh Flow',
        description: 'Implement JWT route checks to support token refresh parameters on headers.',
        status: 'In Progress',
        priority: 'Critical',
        dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        assignee: dev._id,
        creator: pm._id,
        project: project1._id,
        workspace: workspace._id,
        subtasks: [
          { title: 'Define backend JWT expiry times', completed: true },
          { title: 'Build React Axios auth refresh interceptor', completed: false }
        ]
      },
      {
        title: 'Gemini AI task breakdown prompt tuning',
        description: 'Adjust prompt outputs to ensure return structures are clean stringified lists.',
        status: 'To Do',
        priority: 'Medium',
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        assignee: dev._id,
        creator: admin._id,
        project: project1._id,
        workspace: workspace._id,
        subtasks: []
      },
      {
        title: 'Design board UI dark/light layouts',
        description: 'Style glassmorphic panels for columns and dialog cards.',
        status: 'Completed',
        priority: 'Low',
        dueDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        assignee: pm._id,
        creator: pm._id,
        project: project1._id,
        workspace: workspace._id,
        subtasks: [
          { title: 'Create index.css tokens list', completed: true },
          { title: 'Integrate custom scrollbars', completed: true }
        ]
      },
      {
        title: 'Mobile app push alerts endpoints',
        description: 'Coordinate push notification structures for IOS/Android devices.',
        status: 'Backlog',
        priority: 'Low',
        dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
        assignee: null,
        creator: admin._id,
        project: project2._id,
        workspace: workspace._id,
        subtasks: []
      }
    ]);

    console.log('Tasks successfully seeded.');
  } catch (error) {
    console.error('Database seeding error:', error.message);
  }
};

module.exports = seedDatabase;
