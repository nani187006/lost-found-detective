import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from '../App';

describe('End-to-End UI, Accessibility & Multi-Agent Integration Tests', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('has accessible landmarks, skip link, labeled search controls, and alt text on all images', () => {
    render(<App />);

    expect(screen.getByText(/skip to main content/i)).toHaveAttribute('href', '#main-content');
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /main navigation/i })).toBeInTheDocument();

    const images = document.querySelectorAll('img');
    expect(images.length).toBeGreaterThan(0);
    images.forEach((img) => {
      expect(img.getAttribute('alt')?.trim().length).toBeGreaterThan(0);
    });
  });

  it('allows submitting a Found report without student login and shows Campus Desk drop-off instructions', async () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /report lost\/found/i }));
    expect(screen.getByRole('heading', { name: /report lost or found item/i })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/item title/i), {
      target: { value: 'Blue Casio Scientific Calculator' },
    });
    fireEvent.change(screen.getByLabelText(/visual & context description/i), {
      target: { value: 'Found a blue Casio fx-991EX calculator with a green star sticker on the cover.' },
    });
    fireEvent.change(screen.getByLabelText(/hidden verification detail/i), {
      target: { value: 'Green star sticker inside slide cover' },
    });

    fireEvent.click(screen.getByRole('button', { name: /submit & run ai detective pipeline/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Submit Item to Representative Desk/i);
    });
  });

  it('completes full Owner Verification -> 6-Digit Code -> Campus Desk Staff Login -> Handover flow', async () => {
    render(<App />);

    // 1. Go to AI Matches tab
    const nav = screen.getByRole('navigation', { name: /main navigation/i });
    fireEvent.click(within(nav).getByRole('button', { name: /ai matches/i }));
    const verifyButtons = screen.getAllByRole('button', { name: /verify ownership/i });
    expect(verifyButtons.length).toBeGreaterThanOrEqual(1);

    // 2. Filter to >= 70% Ready and open Verify Ownership modal for the Student ID Card match
    fireEvent.click(screen.getByRole('button', { name: /≥ 70% Ready/i }));
    const idHeading = screen.getByRole('heading', { name: /Student ID Card \(Blue Campus Badge\)/i });
    const idCard = idHeading.closest('article');
    expect(idCard).not.toBeNull();
    fireEvent.click(within(idCard).getByRole('button', { name: /verify ownership/i }));
    const verifyDialog = screen.getByRole('dialog', { name: /verify ownership/i });
    expect(verifyDialog).toHaveAttribute('aria-modal', 'true');

    // Answer the 2 verification questions for the demo Student ID Card
    const q1Input = screen.getByLabelText(/^1\./);
    const q2Input = screen.getByLabelText(/^2\./);
    fireEvent.change(q1Input, { target: { value: 'Gold star sticker on back and 4829' } });
    fireEvent.change(q2Input, { target: { value: 'Campus University Blue Central Library' } });

    fireEvent.click(screen.getByRole('button', { name: /submit answers/i }));

    let generatedCode = '';
    await waitFor(() => {
      expect(screen.getByText(/Ownership Verified! Claim Approved/i)).toBeInTheDocument();
      const codeEl = verifyDialog.querySelector('.font-mono.text-3xl');
      expect(codeEl?.textContent).toMatch(/^\d{6}$/);
      generatedCode = codeEl.textContent.trim();
    });

    fireEvent.click(screen.getByRole('button', { name: /^done$/i }));

    // 3. Log in as Campus Desk Staff
    fireEvent.click(screen.getByRole('button', { name: /campus desk login/i }));
    const deskDialog = screen.getByRole('dialog', { name: /campus desk staff login/i });
    expect(deskDialog).toHaveAttribute('aria-modal', 'true');

    fireEvent.click(screen.getByRole('button', { name: /auto-fill/i }));
    fireEvent.click(screen.getByRole('button', { name: /sign in to desk/i }));

    // 4. Verify Live Agent Activity Log is visible to Campus Desk staff and verify Pickup Code
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /campus desk staff portal/i })).toBeInTheDocument();
      expect(screen.getByText(/Live Agent Activity Log/i)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/owner's 6-digit pickup code/i), {
      target: { value: generatedCode },
    });
    fireEvent.click(screen.getByRole('button', { name: /verify & mark claimed/i }));

    await waitFor(() => {
      expect(screen.getByText(new RegExp(`Code #${generatedCode} verified!`, 'i'))).toBeInTheDocument();
      expect(screen.getAllByText(/Claimed by Owner/i).length).toBeGreaterThanOrEqual(1);
    });
  });

  it('allows direct ownership verification on any Found item regardless of match confidence', () => {
    render(<App />);

    // Verify directly from Campus Item Registry for DBMS Textbook (no Lost counterpart needed)
    const verifyDbmsBtn = screen.getByRole('button', {
      name: /verify ownership of Database Management Systems \(DBMS\) Textbook/i,
    });
    fireEvent.click(verifyDbmsBtn);

    const dialog = screen.getByRole('dialog', { name: /verify ownership/i });
    expect(dialog).toHaveTextContent(/Direct Item Claim/i);
  });

  it('toggles between classic Light Mode and Dark Mode cleanly', () => {
    render(<App />);
    const toggleBtn = screen.getByRole('button', { name: /switch to dark mode/i });
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    fireEvent.click(toggleBtn);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(screen.getByRole('button', { name: /switch to light mode/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /switch to light mode/i }));
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });
});
