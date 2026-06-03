const Task = require('../models/Task');
const Project = require('../models/Project');
const User = require('../models/User');

// Helper to make call to Gemini API
const callGemini = async (prompt) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn('GEMINI_API_KEY is not defined in environment variables. Running in mock fallback mode.');
    return null;
  }

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }]
            }
          ]
        })
      }
    );

    const data = await response.json();
    if (data.candidates && data.candidates[0]?.content?.parts[0]?.text) {
      return data.candidates[0].content.parts[0].text;
    }
    throw new Error(data.error?.message || 'Failed to generate response from Gemini API');
  } catch (error) {
    console.error('Gemini API call failed:', error.message);
    return null;
  }
};

// @desc    Break down task into subtasks
// @route   POST /api/ai/task-breakdown
// @access  Private
const getTaskBreakdown = async (req, res, next) => {
  try {
    const { title, description } = req.body;
    if (!title) {
      res.status(400);
      throw new Error('Task title is required for AI breakdown');
    }

    const prompt = `Break down the following task into a checklist of subtasks.
Task Title: "${title}"
Task Description: "${description || ''}"

Return ONLY a valid JSON array of strings representing the subtasks. Do not include markdown codeblocks, do not include any text formatting, do not write anything else. Just the raw array. Example: ["Subtask 1", "Subtask 2"]`;

    const aiResponse = await callGemini(prompt);
    
    let subtasks = [];
    if (aiResponse) {
      try {
        // Clean markdown block wrappers if model returns them
        let cleanText = aiResponse.trim();
        if (cleanText.startsWith('```json')) cleanText = cleanText.substring(7);
        if (cleanText.startsWith('```')) cleanText = cleanText.substring(3);
        if (cleanText.endsWith('```')) cleanText = cleanText.substring(0, cleanText.length - 3);
        
        subtasks = JSON.parse(cleanText.trim());
      } catch (err) {
        console.error('Failed to parse AI JSON response, using fallback matching:', err);
        subtasks = aiResponse.split('\n').map(line => line.replace(/^[-*0-9.\s]+/, '').trim()).filter(Boolean);
      }
    } else {
      // Mock Fallback if API key missing or failed
      subtasks = [
        `Research requirements for "${title}"`,
        `Draft technical specification & endpoints`,
        `Implement core functional components`,
        `Write testing scenarios & verify output`,
        `Request peer review & final deployment merge`
      ];
    }

    res.json({ subtasks });
  } catch (error) {
    next(error);
  }
};

// @desc    Generate a project progress sprint summary
// @route   POST /api/ai/project-summary/:projectId
// @access  Private
const getProjectSummary = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.projectId);
    if (!project) {
      res.status(404);
      throw new Error('Project not found');
    }

    const tasks = await Task.find({ project: req.params.projectId }).populate('assignee');
    const taskSummary = tasks.map(t => ({
      title: t.title,
      status: t.status,
      priority: t.priority,
      assignee: t.assignee ? t.assignee.name : 'Unassigned'
    }));

    const prompt = `Act as an elite project manager and Scrum Master. Provide a concise, professional executive sprint summary for the project "${project.name}" based on the following list of tasks and status items:
${JSON.stringify(taskSummary, null, 2)}

Structure your response into 3 parts:
1. Executive Summary (a short paragraph of general health and velocity)
2. Current Blockers & Risks (flag high priority items or uncompleted tasks)
3. Suggested Next Steps (actionable bullet points for team reallocation)

Keep it highly executive-friendly, clean, and styled directly as markdown text.`;

    const aiResponse = await callGemini(prompt);
    
    if (aiResponse) {
      res.json({ summary: aiResponse });
    } else {
      // Fallback response
      const completed = tasks.filter(t => t.status === 'Completed').length;
      res.json({
        summary: `### Executive Summary
The project **${project.name}** is currently in the **${project.status}** status phase. Out of **${tasks.length}** tasks total, **${completed}** are completed.

### Current Blockers & Risks
- **Backlog Items**: There are still task items in To Do / Backlog status requiring active coordination.
- **Resource Constraints**: Review assignee allocations to prevent task fatigue.

### Suggested Next Steps
1. Re-prioritize high priority pending issues.
2. Align deadlines on outstanding milestones.
3. Review team workload metrics.`
      });
    }
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTaskBreakdown,
  getProjectSummary
};
