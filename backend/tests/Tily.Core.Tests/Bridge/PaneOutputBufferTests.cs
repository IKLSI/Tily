using System.Text;
using Tily.Host.Bridge;
using Xunit;

namespace Tily.Core.Tests.Bridge;

public sealed class PaneOutputBufferTests
{
    private static readonly TimeSpan Timeout = TimeSpan.FromSeconds(5);
    private static readonly TimeSpan BlockedProbe = TimeSpan.FromMilliseconds(300);
    private static readonly byte[] LimitOfOutput = Enumerable.Repeat((byte)'a', (int)PaneOutputBuffer.UnackedCharsLimit).ToArray();

    [Fact]
    public void Append_WhenCharacterSplitBetweenReads_ThenDecodedOnce()
    {
        var buffer = new PaneOutputBuffer("pane-1");
        var bytes = Encoding.UTF8.GetBytes("é😀");

        buffer.Append(bytes.AsSpan(0, 1));
        buffer.Append(bytes.AsSpan(1, 3));
        buffer.Append(bytes.AsSpan(4));

        Assert.Equal("é😀", buffer.Take()?.ToString());
    }

    [Fact]
    public void Append_WhenLargerThanDecodeChunk_ThenKeepsWholeText()
    {
        var buffer = new PaneOutputBuffer("pane-1");
        var text = string.Concat(Enumerable.Repeat("ligne é 😀\r\n", 5000));

        buffer.Append(Encoding.UTF8.GetBytes(text));

        Assert.Equal(text, buffer.Take()?.ToString());
    }

    [Fact]
    public void Take_WhenRecycledBuilder_ThenNextTakeHasOnlyNewText()
    {
        var buffer = new PaneOutputBuffer("pane-1");
        buffer.Append("avant"u8);
        buffer.Recycle(buffer.Take()!);

        buffer.Append("après"u8);

        Assert.Equal("après", buffer.Take()?.ToString());
    }

    [Fact]
    public async Task Append_WhenLimitReached_ThenWaitsUntilAcknowledged()
    {
        var buffer = new PaneOutputBuffer("pane-1");
        var append = Task.Run(() => buffer.Append(LimitOfOutput), TestContext.Current.CancellationToken);
        await Task.Delay(BlockedProbe, TestContext.Current.CancellationToken);
        var blocked = !append.IsCompleted;

        buffer.Acknowledge(LimitOfOutput.Length);
        await append.WaitAsync(Timeout, TestContext.Current.CancellationToken);

        Assert.True(blocked);
    }

    [Fact]
    public async Task Append_WhenLimitReachedAfterRelease_ThenDoesNotWait()
    {
        var buffer = new PaneOutputBuffer("pane-1");
        buffer.Release();

        var append = Task.Run(() => buffer.Append(LimitOfOutput), TestContext.Current.CancellationToken);

        await append.WaitAsync(Timeout, TestContext.Current.CancellationToken);
        Assert.Equal(LimitOfOutput.Length, buffer.Take()?.Length);
    }
}
