import type { MockedObject } from 'vitest'
import { Router } from '@angular/router'
import { RouterTestingModule } from '@angular/router/testing'
import { routes } from './app-routing.module'
import { TestBed } from '@angular/core/testing'
import { provideZoneChangeDetection } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { AppComponent } from './app.component'
import {
  WebsiteContent,
  WebsiteContentService,
} from './website-content.service'

const content = (): WebsiteContent => ({
  heroText: 'Family-centered care',
  aboutText: 'Maven in Behavior',
  insuranceText: '',
  contactText: '',
  contactEmail: '',
  staff: [
    {
      id: 'one',
      name: 'First person',
      photo: 'assets/img/alana.jpg',
      photoX: 20,
      photoY: 30,
    },
    { id: 'two', name: 'Second person' },
  ],
  services: [{ id: 'therapy', name: 'ABA therapy' }],
  insurance: [{ id: 'aetna', name: 'Aetna' }],
})

describe('Maven website editor', () => {
  let website: MockedObject<WebsiteContentService>
  beforeEach(async () => {
    website = {
      load: vi.fn().mockName('WebsiteContentService.load'),
      loadPublished: vi.fn().mockName('WebsiteContentService.loadPublished'),
      signIn: vi.fn().mockName('WebsiteContentService.signIn'),
      signOut: vi.fn().mockName('WebsiteContentService.signOut'),
      update: vi.fn().mockName('WebsiteContentService.update'),
      uploadPhoto: vi.fn().mockName('WebsiteContentService.uploadPhoto'),
    } as unknown as MockedObject<WebsiteContentService>
    website.load.mockResolvedValue(content())
    website.loadPublished.mockResolvedValue(null)
    website.signIn.mockResolvedValue()
    website.signOut.mockResolvedValue()
    website.update.mockImplementation(async (current, change) => {
      const next = structuredClone(current)
      change(next)
      return next
    })
    await TestBed.configureTestingModule({
      imports: [FormsModule, RouterTestingModule.withRoutes(routes)],
      declarations: [AppComponent],
      providers: [
        provideZoneChangeDetection(),
        { provide: WebsiteContentService, useValue: website },
      ],
    }).compileComponents()
  })
  async function setup(cms = true) {
    await TestBed.inject(Router).navigateByUrl(cms ? '/cms' : '/')
    const fixture = TestBed.createComponent(AppComponent)
    fixture.detectChanges()
    await fixture.whenStable()
    fixture.detectChanges()
    return fixture
  }
  it('offers "Read more" only for biographies cut off by the preview', async () => {
    const data = content()
    data.staff[0].description = 'A long biography sentence. '.repeat(60)
    data.staff[1].description = 'Short biography.'
    website.load.mockResolvedValue(data)
    const fixture = await setup(false)
    document.body.append(fixture.nativeElement) // real layout for measuring
    fixture.detectChanges()
    const [long, short] = fixture.nativeElement.querySelectorAll(
      '#staff-list article'
    )
    expect(short.querySelector('.read-more')).toBeNull()
    const button = long.querySelector('.read-more') as HTMLButtonElement
    expect(button.textContent.trim()).toBe('Read more')
    expect(button.getAttribute('aria-expanded')).toBe('false')
    const clampedHeight = long.querySelector('.bio').clientHeight

    button.click()
    fixture.detectChanges()
    expect(long.querySelector('.bio').classList).toContain('expanded')
    expect(long.querySelector('.bio').clientHeight).toBeGreaterThan(
      clampedHeight
    )
    expect(button.textContent.trim()).toBe('Read less')
    expect(button.getAttribute('aria-expanded')).toBe('true')
    fixture.nativeElement.remove()
  })
  it('loads profiles without showing editing controls or removed content', async () => {
    const fixture = await setup(false)
    expect(fixture.nativeElement.querySelector('button.edit')).toBeNull()
    expect(
      fixture.nativeElement.querySelectorAll('#staff-list article').length
    ).toBe(2)
    expect(fixture.nativeElement.textContent).not.toContain(
      'Small steps. A meaningful beginning.'
    )
    expect(fixture.nativeElement.textContent).not.toContain(
      'Discover how we can help'
    )
    expect(fixture.nativeElement.textContent).not.toContain(
      'Thoughtful support'
    )
    expect(fixture.componentInstance.editing).toBe(false)
    expect(fixture.nativeElement.querySelector('.adminbar')).toBeNull()
  })
  it('shows the edit button only on /cms and still requires sign-in', async () => {
    const fixture = await setup()
    expect(fixture.nativeElement.querySelector('button.edit')).not.toBeNull()
    expect(fixture.componentInstance.editing).toBe(false)
    expect(website.signIn).not.toHaveBeenCalled()
    await fixture.componentInstance.startEditing()
    fixture.detectChanges()
    expect(website.signIn).toHaveBeenCalledTimes(1)
    expect(fixture.nativeElement.querySelector('.adminbar')).not.toBeNull()
    await TestBed.inject(Router).navigateByUrl('/')
    fixture.detectChanges()
    expect(fixture.componentInstance.editing).toBe(false)
    expect(fixture.nativeElement.querySelector('button.edit')).toBeNull()
    expect(fixture.nativeElement.querySelector('.adminbar')).toBeNull()
  })
  it('does not start sign-in from the public homepage', async () => {
    const fixture = await setup(false)
    await fixture.componentInstance.startEditing()
    expect(website.signIn).not.toHaveBeenCalled()
    expect(fixture.componentInstance.editing).toBe(false)
  })
  it('does not unlock editing when sign-in is denied, and says why in the header', async () => {
    const fixture = await setup()
    const app = fixture.componentInstance
    vi.spyOn(console, 'error').mockReturnValue(undefined)
    website.signIn.mockRejectedValue(new Error('Wrong account'))
    await app.startEditing()
    fixture.detectChanges()
    expect(app.editing).toBe(false)
    expect(app.error).toBe('Wrong account')
    const alert = fixture.nativeElement.querySelector('header [role="alert"]')
    expect(alert?.textContent.trim()).toBe('Wrong account')
    expect(console.error).toHaveBeenCalled()
    expect(fixture.nativeElement.querySelector('.adminbar')).toBeNull()
  })
  it('saves crop positions for one profile without replacing other sections', async () => {
    const app = (await setup()).componentInstance
    await app.startEditing()
    app.editItem('staff', app.content.staff[0])
    app.draft.photoX = 70
    app.draft.photoY = 10
    await app.save()
    expect(app.content.staff[0].photoX).toBe(70)
    expect(app.content.staff[0].photoY).toBe(10)
    expect(app.content.staff[1].name).toBe('Second person')
    expect(app.content.services[0].name).toBe('ABA therapy')
  })
  it('removes only the selected staff member', async () => {
    const app = (await setup()).componentInstance
    await app.startEditing()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    await app.deleteItem('staff', app.content.staff[0])
    expect(app.content.staff.map((item) => item.id)).toEqual(['two'])
    expect(app.content.insurance.length).toBe(1)
  })
  it('shows the contact message and address as separate CMS paragraphs', async () => {
    const data = content()
    data.contactText = 'Call us.'
    data.contactAddress = '1 Main St.'
    website.load.mockResolvedValue(data)
    const fixture = await setup()
    const text = (id: string) =>
      fixture.nativeElement.querySelector(id)?.innerText ?? null
    document.body.append(fixture.nativeElement) // innerText needs layout
    expect(text('#contactText')).toBe('Call us.')
    expect(text('#contactAddress')).toBe('1 Main St.')

    // Content saved before the address field existed shows no address.
    delete fixture.componentInstance.content.contactAddress
    fixture.detectChanges()
    expect(text('#contactAddress')).toBeNull()

    const app = fixture.componentInstance
    await app.startEditing()
    app.editText('contactAddress')
    expect(app.textValue).toBe('')
    app.textValue = '  7000 SW 62nd Ave  '
    await app.save()
    fixture.detectChanges()
    expect(app.content.contactAddress).toBe('7000 SW 62nd Ave')
    expect(app.content.contactText).toBe('Call us.')
    expect(text('#contactAddress')).toBe('7000 SW 62nd Ave')
    fixture.nativeElement.remove()
  })
  it('centers and clamps photo focal points', async () => {
    const app = (await setup()).componentInstance
    app.draft = { id: 'one', name: 'Test', photoX: 10, photoY: 90 }
    app.centerPhoto()
    expect(app.photoFocus(app.draft)).toEqual({
      '--focus-x': 0.5,
      '--focus-y': 0.5,
    })
    expect(
      app.photoFocus({ id: 'one', name: 'Test', photoX: -30, photoY: 120 })
    ).toEqual({ '--focus-x': 0, '--focus-y': 1 })
  })
  it('keeps the focal point visible when the portrait box changes shape', () => {
    const portrait = document.createElement('div')
    portrait.className = 'portrait'
    const img = document.createElement('img')
    portrait.append(img)
    document.body.append(portrait)
    // A tall photo (ratio 1.4) with the face near the top.
    img.style.setProperty('--photo-ratio', '1.4')
    img.style.setProperty('--focus-x', '0.5')
    img.style.setProperty('--focus-y', '0.2')
    portrait.style.height = '280px'
    // Narrow boxes clamp to the photo's top edge; the wide box (where the old
    // 50% crop cut off the head) centers the face exactly.
    for (const width of [210, 390, 670]) {
      portrait.style.width = `${width}px`
      const coverH = width * 1.4
      const offsetY = parseFloat(
        getComputedStyle(img).objectPosition.split(' ')[1]
      )
      const expected = Math.min(0, Math.max(280 - coverH, 140 - 0.2 * coverH))
      expect(offsetY).toBeCloseTo(expected, 0)
    }
    expect(140 - 0.2 * 670 * 1.4).toBeLessThan(0) // sanity: 670 is unclamped
    portrait.remove()
  })
  it('adds a service and removes a photo independently', async () => {
    const app = (await setup()).componentInstance
    await app.startEditing()
    app.editItem('services')
    app.draft.name = 'Consultation'
    await app.save()
    expect(app.content.services.length).toBe(2)
    app.editItem('staff', app.content.staff[0])
    app.removePhoto()
    await app.save()
    expect(app.content.staff[0].photo).toBe('')
    expect(app.content.staff.length).toBe(2)
  })
  it('saves staff order in both directions without changing profile data or other sections', async () => {
    const app = (await setup()).componentInstance
    await app.startEditing()
    const original = structuredClone(app.content)
    await app.moveStaff(app.content.staff[1], -1)
    expect(app.content.staff.map((item) => item.id)).toEqual(['two', 'one'])
    expect(app.content.staff[1]).toEqual(original.staff[0])
    expect(app.content.services).toEqual(original.services)
    expect(app.content.insurance).toEqual(original.insurance)
    await app.moveStaff(app.content.staff[0], 1)
    expect(app.content.staff).toEqual(original.staff)
  })
  it('shows reorder controls only in CMS edit mode and disables list boundaries', async () => {
    const fixture = await setup(),
      app = fixture.componentInstance
    expect(
      fixture.nativeElement.querySelector(
        '[aria-label="Move First person earlier"]'
      )
    ).toBeNull()
    await app.startEditing()
    fixture.detectChanges()
    expect(
      fixture.nativeElement.querySelector(
        '[aria-label="Move First person earlier"]'
      ).disabled
    ).toBe(true)
    expect(
      fixture.nativeElement.querySelector(
        '[aria-label="Move Second person later"]'
      ).disabled
    ).toBe(true)
    await TestBed.inject(Router).navigateByUrl('/')
    fixture.detectChanges()
    expect(
      fixture.nativeElement.querySelector(
        '[aria-label="Move First person later"]'
      )
    ).toBeNull()
    await app.moveStaff(app.content.staff[0], 1)
    expect(website.update).not.toHaveBeenCalled()
  })
  it('keeps the displayed order on save failure and allows retrying', async () => {
    const app = (await setup()).componentInstance
    await app.startEditing()
    website.update.mockRejectedValue(new Error('Save failed'))
    await app.moveStaff(app.content.staff[0], 1)
    expect(app.content.staff.map((item) => item.id)).toEqual(['one', 'two'])
    expect(app.reorderingStaff).toBe(false)
    expect(app.error).toBe('Save failed')
  })
})
