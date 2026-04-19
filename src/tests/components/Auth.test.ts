/**
 * Authentication component tests
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import LoginForm from '@/components/auth/LoginForm.vue'
import RegisterForm from '@/components/auth/RegisterForm.vue'

describe('Authentication Components', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  describe('LoginForm', () => {
    it('renders login form correctly', () => {
      const wrapper = mount(LoginForm)
      expect(wrapper.find('form').exists()).toBe(true)
      expect(wrapper.find('input[type="email"]').exists()).toBe(true)
      expect(wrapper.find('input[type="password"]').exists()).toBe(true)
      expect(wrapper.find('button[type="submit"]').exists()).toBe(true)
    })

    it('validates email input', async () => {
      const wrapper = mount(LoginForm)
      const emailInput = wrapper.find('input[type="email"]')
      
      await emailInput.setValue('invalid-email')
      await emailInput.trigger('blur')
      
      // Check if validation error is shown
      const errorMessage = wrapper.find('.text-red-500')
      expect(errorMessage.exists()).toBe(true)
    })

    it('validates required fields', async () => {
      const wrapper = mount(LoginForm)
      const submitButton = wrapper.find('button[type="submit"]')
      
      await submitButton.trigger('click')
      
      // Check if validation errors are shown
      const errorMessages = wrapper.findAll('.text-red-500')
      expect(errorMessages.length).toBeGreaterThan(0)
    })

    it('submits form with valid data', async () => {
      const mockLogin = vi.fn()
      const wrapper = mount(LoginForm, {
        global: {
          mocks: {
            $store: {
              dispatch: mockLogin
            }
          }
        }
      })
      
      const emailInput = wrapper.find('input[type="email"]')
      const passwordInput = wrapper.find('input[type="password"]')
      const submitButton = wrapper.find('button[type="submit"]')
      
      await emailInput.setValue('test@example.com')
      await passwordInput.setValue('password123')
      await submitButton.trigger('click')
      
      expect(mockLogin).toHaveBeenCalledWith('auth/login', {
        email: 'test@example.com',
        password: 'password123'
      })
    })
  })

  describe('RegisterForm', () => {
    it('renders register form correctly', () => {
      const wrapper = mount(RegisterForm)
      expect(wrapper.find('form').exists()).toBe(true)
      expect(wrapper.find('input[name="fullName"]').exists()).toBe(true)
      expect(wrapper.find('input[type="email"]').exists()).toBe(true)
      expect(wrapper.find('input[type="password"]').exists()).toBe(true)
      expect(wrapper.find('select[name="role"]').exists()).toBe(true)
    })

    it('validates password confirmation', async () => {
      const wrapper = mount(RegisterForm)
      const passwordInput = wrapper.find('input[type="password"]')
      const confirmPasswordInput = wrapper.find('input[name="confirmPassword"]')
      
      await passwordInput.setValue('password123')
      await confirmPasswordInput.setValue('differentpassword')
      await confirmPasswordInput.trigger('blur')
      
      // Check if password mismatch error is shown
      const errorMessage = wrapper.find('.text-red-500')
      expect(errorMessage.exists()).toBe(true)
    })

    it('validates password strength', async () => {
      const wrapper = mount(RegisterForm)
      const passwordInput = wrapper.find('input[type="password"]')
      
      await passwordInput.setValue('123')
      await passwordInput.trigger('blur')
      
      // Check if password strength error is shown
      const errorMessage = wrapper.find('.text-red-500')
      expect(errorMessage.exists()).toBe(true)
    })

    it('submits form with valid data', async () => {
      const mockRegister = vi.fn()
      const wrapper = mount(RegisterForm, {
        global: {
          mocks: {
            $store: {
              dispatch: mockRegister
            }
          }
        }
      })
      
      const fullNameInput = wrapper.find('input[name="fullName"]')
      const emailInput = wrapper.find('input[type="email"]')
      const passwordInput = wrapper.find('input[type="password"]')
      const roleSelect = wrapper.find('select[name="role"]')
      const submitButton = wrapper.find('button[type="submit"]')
      
      await fullNameInput.setValue('Test User')
      await emailInput.setValue('test@example.com')
      await passwordInput.setValue('password123')
      await roleSelect.setValue('developer')
      await submitButton.trigger('click')
      
      expect(mockRegister).toHaveBeenCalledWith('auth/register', {
        fullName: 'Test User',
        email: 'test@example.com',
        password: 'password123',
        role: 'developer'
      })
    })
  })
})
