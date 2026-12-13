import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SwipeableItem } from "../swipeable-item";

/**
 * A tap is not a swipe (client_answers_2026_12_13_spec.md §2.1). A thumb
 * pressing a row drifts a few pixels; 5 px of it used to cancel the click, so
 * tapping a conversation did nothing.
 */
const touch = (clientX: number, clientY: number) => ({ touches: [{ clientX, clientY }] });

/** As in the inbox: the row that navigates is the swipe item's parent. */
function renderRow() {
  const onOpen = vi.fn();
  render(
    <div onClick={onOpen}>
      <SwipeableItem onDelete={vi.fn()} deleteLabel="Supprimer">
        <p>Conversation</p>
      </SwipeableItem>
    </div>
  );
  return { onOpen, row: screen.getByText("Conversation") };
}

describe("SwipeableItem", () => {
  it("lets a tap that drifts a few pixels through", () => {
    const { onOpen, row } = renderRow();

    fireEvent.touchStart(row, touch(100, 100));
    fireEvent.touchMove(row, touch(93, 102));
    fireEvent.touchEnd(row);
    fireEvent.click(row);

    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("still swallows the click that ends a real swipe", () => {
    const { onOpen, row } = renderRow();

    fireEvent.touchStart(row, touch(200, 100));
    fireEvent.touchMove(row, touch(170, 101));
    fireEvent.touchMove(row, touch(140, 101));
    fireEvent.touchEnd(row);
    fireEvent.click(row);

    expect(onOpen).not.toHaveBeenCalled();
  });
});
