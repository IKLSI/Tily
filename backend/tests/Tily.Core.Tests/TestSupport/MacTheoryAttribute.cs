using System.Runtime.CompilerServices;
using Xunit;

namespace Tily.Core.Tests.TestSupport;

public sealed class MacTheoryAttribute : TheoryAttribute
{
    public MacTheoryAttribute([CallerFilePath] string? sourceFilePath = null, [CallerLineNumber] int sourceLineNumber = -1)
        : base(sourceFilePath, sourceLineNumber)
    {
        if (!OperatingSystem.IsMacOS())
        {
            Skip = MacFactAttribute.SkipReason;
        }
    }
}
