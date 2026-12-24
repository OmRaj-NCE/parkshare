import { test, expect } from '@playwright/test'

test.describe('Public pages', () => {
  test('homepage loads', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle(/ParkShare/)
    await expect(page.getByRole('heading', { name: /Your Space/i })).toBeVisible()
  })

  test('find parking page loads', async ({ page }) => {
    await page.goto('/find-parking')
    await expect(page.getByRole('heading', { name: 'Find parking' })).toBeVisible()
  })

  test('how it works page loads', async ({ page }) => {
    await page.goto('/how-it-works')
    await expect(page.getByRole('heading', { name: 'How ParkShare works' })).toBeVisible()
  })

  test('for businesses page loads', async ({ page }) => {
    await page.goto('/for-businesses')
    await expect(page.getByRole('heading', { name: /for businesses/i })).toBeVisible()
  })

  test('login page loads', async ({ page }) => {
    await page.goto('/login')
    await expect(page.getByRole('heading', { name: /Log in/i })).toBeVisible()
  })

  test('register page loads', async ({ page }) => {
    await page.goto('/register')
    await expect(page.getByRole('heading', { name: /Create your ParkShare/i })).toBeVisible()
  })

  test('FAQ page loads', async ({ page }) => {
    await page.goto('/faq')
    await expect(page.getByRole('heading', { name: /Frequently asked/i })).toBeVisible()
  })

  test('legal pages load', async ({ page }) => {
    for (const path of ['/terms', '/privacy', '/refund-policy']) {
      await page.goto(path)
      await expect(page.getByText(/DRAFT/i).first()).toBeVisible()
    }
  })
})

test.describe('Route protection', () => {
  test('customer dashboard redirects to login when logged out', async ({ page }) => {
    await page.goto('/customer')
    await page.waitForURL(/\/login/)
    expect(page.url()).toContain('/login')
  })

  test('host dashboard redirects to login when logged out', async ({ page }) => {
    await page.goto('/host')
    await page.waitForURL(/\/login/)
    expect(page.url()).toContain('/login')
  })

  test('operator dashboard redirects to login when logged out', async ({ page }) => {
    await page.goto('/operator')
    await page.waitForURL(/\/login/)
    expect(page.url()).toContain('/login')
  })

  test('admin dashboard redirects to login when logged out', async ({ page }) => {
    await page.goto('/admin')
    await page.waitForURL(/\/login/)
    expect(page.url()).toContain('/login')
  })

  test('notifications page redirects to login when logged out', async ({ page }) => {
    await page.goto('/notifications')
    await page.waitForURL(/\/login/)
    expect(page.url()).toContain('/login')
  })
})