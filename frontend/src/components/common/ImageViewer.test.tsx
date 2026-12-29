import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@/i18n';
import { ImageViewer } from './ImageViewer';

const images = [
  { src: '/a.webp', alt: 'First screen', caption: 'Dashboard' },
  { src: '/b.webp', alt: 'Second screen' },
];

// jsdom has no modal dialogs.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
});

const swipe = (from: number, to: number) => {
  const image = screen.getByRole('img');
  fireEvent.touchStart(image, { touches: [{ clientX: from, clientY: 100 }] });
  fireEvent.touchEnd(image, { changedTouches: [{ clientX: to, clientY: 105 }] });
};

describe('ImageViewer', () => {
  it('moves with buttons, arrow keys and swipes, and wraps around', async () => {
    render(<ImageViewer images={images} start={0} onClose={() => undefined} />);
    expect(screen.getByRole('img', { name: 'First screen' })).toBeInTheDocument();
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Next image' }));
    expect(screen.getByRole('status')).toHaveTextContent('2 of 2');
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'ArrowRight' });
    expect(screen.getByRole('status')).toHaveTextContent('1 of 2');
    swipe(300, 100);
    expect(screen.getByRole('status')).toHaveTextContent('2 of 2');
    swipe(100, 300);
    expect(screen.getByRole('status')).toHaveTextContent('1 of 2');
  });

  it('zooms and closes', async () => {
    const onClose = vi.fn();
    render(<ImageViewer images={images} start={1} onClose={onClose} />);
    await userEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'ArrowRight' });
    expect(screen.getByRole('status')).toHaveTextContent('2 of 2'); // Arrows scroll while zoomed.
    await userEvent.click(screen.getByRole('button', { name: 'Zoom out' }));
    await userEvent.click(screen.getByRole('button', { name: 'Close image viewer' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
