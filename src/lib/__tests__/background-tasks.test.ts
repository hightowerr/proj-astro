import { beforeEach, describe, expect, it, vi } from "vitest"
import { runAfterResponse } from "@/lib/background-tasks"

const { afterMock } = vi.hoisted(() => ({ afterMock: vi.fn() }))

// vi.mock is hoisted above the imports, so the module under test sees the mock.
vi.mock("next/server", () => ({ after: afterMock }))

describe("runAfterResponse", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("hands the task to next/server after() inside a request scope", () => {
    const task = Promise.resolve("sent")

    runAfterResponse(task)

    expect(afterMock).toHaveBeenCalledTimes(1)
    expect(afterMock).toHaveBeenCalledWith(task)
  })

  it("returns synchronously without awaiting the task", () => {
    let settled = false
    const task = new Promise<void>((resolve) => setTimeout(() => { settled = true; resolve() }, 10))

    runAfterResponse(task)

    expect(settled).toBe(false)
  })

  it("does not throw when after() is called outside a request scope", async () => {
    afterMock.mockImplementation(() => {
      throw new Error("`after` was called outside a request scope.")
    })
    const task = Promise.resolve("sent")

    expect(() => runAfterResponse(task)).not.toThrow()
    await expect(task).resolves.toBe("sent")
  })
})
