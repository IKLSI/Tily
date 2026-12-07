using Xunit;

namespace Tily.Core.Tests.TestSupport;

public sealed class MacTheoryAttribute : TheoryAttribute
{
    public MacTheoryAttribute()
    {
        if (!OperatingSystem.IsMacOS())
        {
            Skip = MacFactAttribute.SkipReason;
        }
    }
}
