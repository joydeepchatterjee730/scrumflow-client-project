/**
 * Task Board component tests
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import TaskBoard from '@/components/kanban/TaskBoard.vue'
import TaskCard from '@/components/kanban/TaskCard.vue'

// Mock the task store
const mockTaskStore = {
  tasks: [
    {
      id: 1,
      title: 'Test Task 1',
      description: 'Description 1',
      status: 'todo',
      priority: 'high',
      assignee: { id: 1, fullName: 'John Doe' },
      project: { id: 1, name: 'Test Project' }
    },
    {
      id: 2,
      title: 'Test Task 2',
      description: 'Description 2',
      status: 'in_progress',
      priority: 'medium',
      assignee: { id: 2, fullName: 'Jane Smith' },
      project: { id: 1, name: 'Test Project' }
    },
    {
      id: 3,
      title: 'Test Task 3',
      description: 'Description 3',
      status: 'done',
      priority: 'low',
      assignee: null,
      project: { id: 1, name: 'Test Project' }
    }
  ],
  loading: false,
  error: null,
  fetchTasks: vi.fn(),
  updateTaskStatus: vi.fn(),
  createTask: vi.fn()
}

describe('TaskBoard Component', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.mock('@/stores/task', () => ({
      useTaskStore: () => mockTaskStore
    }))
  })

  it('renders task board with columns', () => {
    const wrapper = mount(TaskBoard, {
      props: {
        projectId: 1
      }
    })

    expect(wrapper.find('.task-board').exists()).toBe(true)
    expect(wrapper.findAll('.kanban-column').length).toBe(3) // todo, in_progress, done
    expect(wrapper.find('[data-testid="todo-column"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="in-progress-column"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="done-column"]').exists()).toBe(true)
  })

  it('displays tasks in correct columns', () => {
    const wrapper = mount(TaskBoard, {
      props: {
        projectId: 1
      }
    })

    const todoColumn = wrapper.find('[data-testid="todo-column"]')
    const inProgressColumn = wrapper.find('[data-testid="in-progress-column"]')
    const doneColumn = wrapper.find('[data-testid="done-column"]')

    // Check tasks are in correct columns
    expect(todoColumn.findAllComponents(TaskCard).length).toBe(1)
    expect(inProgressColumn.findAllComponents(TaskCard).length).toBe(1)
    expect(doneColumn.findAllComponents(TaskCard).length).toBe(1)
  })

  it('shows loading state', async () => {
    mockTaskStore.loading = true
    
    const wrapper = mount(TaskBoard, {
      props: {
        projectId: 1
      }
    })

    expect(wrapper.find('.loading-spinner').exists()).toBe(true)
  })

  it('shows error state', async () => {
    mockTaskStore.error = 'Failed to load tasks'
    
    const wrapper = mount(TaskBoard, {
      props: {
        projectId: 1
      }
    })

    expect(wrapper.find('.error-message').exists()).toBe(true)
    expect(wrapper.text()).toContain('Failed to load tasks')
  })

  it('opens create task modal when add button is clicked', async () => {
    const wrapper = mount(TaskBoard, {
      props: {
        projectId: 1
      }
    })

    const addButton = wrapper.find('[data-testid="add-task-button"]')
    await addButton.trigger('click')

    expect(wrapper.find('[data-testid="create-task-modal"]').exists()).toBe(true)
  })

  it('filters tasks by assignee', async () => {
    const wrapper = mount(TaskBoard, {
      props: {
        projectId: 1
      }
    })

    const filterSelect = wrapper.find('[data-testid="assignee-filter"]')
    await filterSelect.setValue('1') // Filter by John Doe

    // Should only show tasks assigned to John Doe
    const todoColumn = wrapper.find('[data-testid="todo-column"]')
    expect(todoColumn.findAllComponents(TaskCard).length).toBe(1)
  })

  it('filters tasks by priority', async () => {
    const wrapper = mount(TaskBoard, {
      props: {
        projectId: 1
      }
    })

    const filterSelect = wrapper.find('[data-testid="priority-filter"]')
    await filterSelect.setValue('high')

    // Should only show high priority tasks
    const todoColumn = wrapper.find('[data-testid="todo-column"]')
    expect(todoColumn.findAllComponents(TaskCard).length).toBe(1)
  })

  it('handles drag and drop between columns', async () => {
    const wrapper = mount(TaskBoard, {
      props: {
        projectId: 1
      }
    })

    const todoColumn = wrapper.find('[data-testid="todo-column"]')
    const inProgressColumn = wrapper.find('[data-testid="in-progress-column"]')
    const taskCard = todoColumn.findComponent(TaskCard)

    // Simulate drag and drop
    await taskCard.trigger('dragstart')
    await inProgressColumn.trigger('drop')

    expect(mockTaskStore.updateTaskStatus).toHaveBeenCalledWith(1, 'in_progress')
  })

  it('refreshes tasks when refresh button is clicked', async () => {
    const wrapper = mount(TaskBoard, {
      props: {
        projectId: 1
      }
    })

    const refreshButton = wrapper.find('[data-testid="refresh-button"]')
    await refreshButton.trigger('click')

    expect(mockTaskStore.fetchTasks).toHaveBeenCalledWith(1)
  })
})

describe('TaskCard Component', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('renders task information correctly', () => {
    const task = {
      id: 1,
      title: 'Test Task',
      description: 'Test Description',
      status: 'todo',
      priority: 'high',
      assignee: { id: 1, fullName: 'John Doe' },
      project: { id: 1, name: 'Test Project' }
    }

    const wrapper = mount(TaskCard, {
      props: {
        task
      }
    })

    expect(wrapper.text()).toContain('Test Task')
    expect(wrapper.text()).toContain('Test Description')
    expect(wrapper.text()).toContain('John Doe')
    expect(wrapper.find('.priority-high').exists()).toBe(true)
  })

  it('shows correct priority badge', () => {
    const task = {
      id: 1,
      title: 'Test Task',
      priority: 'critical',
      assignee: null
    }

    const wrapper = mount(TaskCard, {
      props: {
        task
      }
    })

    expect(wrapper.find('.priority-critical').exists()).toBe(true)
  })

  it('shows unassigned placeholder when no assignee', () => {
    const task = {
      id: 1,
      title: 'Test Task',
      assignee: null
    }

    const wrapper = mount(TaskCard, {
      props: {
        task
      }
    })

    expect(wrapper.text()).toContain('Unassigned')
  })

  it('opens edit modal when edit button is clicked', async () => {
    const task = {
      id: 1,
      title: 'Test Task'
    }

    const wrapper = mount(TaskCard, {
      props: {
        task
      }
    })

    const editButton = wrapper.find('[data-testid="edit-task-button"]')
    await editButton.trigger('click')

    // Should emit edit event
    expect(wrapper.emitted('edit')).toBeTruthy()
    expect(wrapper.emitted('edit')[0]).toEqual([task])
  })

  it('emits delete event when delete button is clicked', async () => {
    const task = {
      id: 1,
      title: 'Test Task'
    }

    const wrapper = mount(TaskCard, {
      props: {
        task
      }
    })

    const deleteButton = wrapper.find('[data-testid="delete-task-button"]')
    await deleteButton.trigger('click')

    // Should emit delete event
    expect(wrapper.emitted('delete')).toBeTruthy()
    expect(wrapper.emitted('delete')[0]).toEqual([task])
  })
})
